import { STATUS } from "./state";
import { Event, APPROVAL_TYPE, EVENT } from "./event";
import { Reservation } from "./reservation";

export type Failure =
  | "UNAUTHORIZED"
  | "REQUIRE_APPROVALS_NOT_MET"
  | "EVENT_NOT_POSSIBLE";

/**
 * Checks if all required approvals are met after adding a new approval type.
 * Returns "SUCCESS" if all approvals are met, otherwise "REQUIRE_APPROVALS_NOT_MET".
 */
function ensureAllApprovalsMet(
  current: Reservation,
  newApprovalType: APPROVAL_TYPE
): Failure | "SUCCESS" {
  const newApprovals = new Set([...current.receivedApprovals, newApprovalType]);
  const allApproved = current.requiredApprovals.every((req) =>
    newApprovals.has(req)
  );
  return allApproved ? "SUCCESS" : "REQUIRE_APPROVALS_NOT_MET";
}

/**
 * Restores the reservation to its previous state from logs.
 * Used for undo operations.
 */
function undoFromLogs(current: Reservation): Reservation {
  const lastLog = current.logs[current.logs.length - 2];
  return {
    ...current,
    ...lastLog,
    receivedApprovals: lastLog.receivedApprovals
      ? new Set(lastLog.receivedApprovals)
      : current.receivedApprovals,
  };
}

/**
 * Adds an approval type to the reservation's receivedApprovals.
 * Returns a partial reservation with the updated receivedApprovals.
 */
function withApproval(
  current: Reservation,
  approvalType: APPROVAL_TYPE
): Reservation {
  return {
    ...current,
    receivedApprovals: new Set([...current.receivedApprovals, approvalType]),
  };
}

// Type definitions for the state machine
export type TransitionContext = {
  current: Reservation;
  event: Event;
};

export type Transition = {
  target: (context: TransitionContext) => Reservation;
  guard: (context: TransitionContext) => Failure | "SUCCESS";
};

export type StateTransitions = Partial<Record<EVENT, Transition>>;

export type Machine = Partial<Record<STATUS, StateTransitions>>;

function excludeSubmittedPayloads({
  event,
  current,
}: {
  event: Event;
  current: Reservation;
}) {
  const approvalMap = {
    storeId: APPROVAL_TYPE.STORE,
    time: APPROVAL_TYPE.TIME,
    service: APPROVAL_TYPE.SERVICE,
    address: APPROVAL_TYPE.ADDRESS,
  } as const;

  const approvalsToRemove = (
    Object.keys(approvalMap) as Array<keyof typeof approvalMap>
  )
    .filter((key) => key in event.payload)
    .map((key) => approvalMap[key]);

  return new Set(
    Array.from(current.receivedApprovals).filter(
      (approval) => !approvalsToRemove.includes(approval as APPROVAL_TYPE)
    )
  );
}

export const machine: Machine = {
  [STATUS.SUBMITTED]: {
    [EVENT.SUBMIT]: {
      target: ({ current, event }: TransitionContext) => ({
        ...current,
        status: STATUS.SUBMITTED,
        /* 
          resubmitted store/time/service/address will be excluded from receivedApprovals to allow re-approval
         */
        receivedApprovals: excludeSubmittedPayloads({ event, current }),
      }),
      /* 
        1. re-submission only allowed if current reservation status is submitted or confirmed
      */
      guard: (_: TransitionContext) => "SUCCESS",
    },

    // Approvals for INSTORE reservations
    [EVENT.APPROVE_INSTORE_STORE]: {
      target: ({ current }: TransitionContext) => ({
        ...withApproval(current, APPROVAL_TYPE.STORE),
        status: STATUS.SUBMITTED,
      }),
      /*
        1. Only admins can approve by type check
        2. Only SPA and ECM roles can approve STORE
      */
      guard: ({ event }: TransitionContext) => {
        if (
          event.payload.admin?.role !== "SPA" &&
          event.payload.admin?.role !== "ECM"
        )
          return "UNAUTHORIZED";
        return "SUCCESS";
      },
    },
    [EVENT.APPROVE_INSTORE_TIME]: {
      target: ({ current }: TransitionContext) => ({
        ...withApproval(current, APPROVAL_TYPE.TIME),
        status: STATUS.CONFIRMED,
      }),
      /*
        1. Only admins can approve, already guaranteed by type check
        2. Time has been guaranteed by type check
        3. Time can be approved if only if all required approvals are met
      */
      guard: ({ current }: TransitionContext) =>
        ensureAllApprovalsMet(current, APPROVAL_TYPE.TIME),
    },

    // Approvals for ONSITE reservations
    [EVENT.APPROVE_ONSITE_SERVICE]: {
      target: ({ current }: TransitionContext) => ({
        ...withApproval(current, APPROVAL_TYPE.SERVICE),
        status: STATUS.SUBMITTED,
      }),
      /*
        1. Only admins can approve, already guaranteed by type check
        2. Only SPA and ECM roles can approve SERVICE
        3. Service has been guaranteed by type check
      */
      guard: ({ event }: TransitionContext) => {
        if (
          event.payload.admin?.role !== "SPA" &&
          event.payload.admin?.role !== "ECM"
        )
          return "UNAUTHORIZED";
        return "SUCCESS";
      },
    },
    [EVENT.APPROVE_ONSITE_TIME]: {
      target: ({ current }: TransitionContext) => ({
        ...withApproval(current, APPROVAL_TYPE.TIME),
        status: STATUS.SUBMITTED,
      }),
      guard: ({ current }: TransitionContext) =>
        ensureAllApprovalsMet(current, APPROVAL_TYPE.TIME),
    },
    [EVENT.APPROVE_ONSITE_ADDRESS]: {
      target: ({ current }: TransitionContext) => ({
        ...withApproval(current, APPROVAL_TYPE.ADDRESS),
        status: STATUS.CONFIRMED,
      }),
      /*
        1. Only admins can approve, already guaranteed by type check
        2. Address has been guaranteed by type check
        3. Address can be approved if only if all required approvals are met
      */
      guard: ({ current, event }: TransitionContext) => {
        if (!event.payload.admin?.adminId) return "UNAUTHORIZED";
        return ensureAllApprovalsMet(current, APPROVAL_TYPE.ADDRESS);
      },
    },
    [EVENT.CANCEL]: {
      target: ({ current }: TransitionContext) => ({
        ...current,
        status: STATUS.CANCELLED,
      }),
      /*
        1. Only admins can cancel, already guaranteed by type check
      */
      guard: (_: TransitionContext) => "SUCCESS",
    },
    [EVENT.COMPLETE]: {
      target: ({ current }: TransitionContext) => current,
      /* 
        cannot complete from submitted state
       */
      guard: (_: TransitionContext) => "REQUIRE_APPROVALS_NOT_MET",
    },
    [EVENT.REPORT_FAILURE]: {
      target: ({ current }: TransitionContext) => ({
        ...current,
        status: STATUS.FAILED,
      }),
      /*
        cannot report failure from submitted state
      */
      guard: (_: TransitionContext) => "REQUIRE_APPROVALS_NOT_MET",
    },
    [EVENT.UNDO]: {
      target: ({ current }: TransitionContext) => ({
        ...current,
        status: STATUS.SUBMITTED,
      }),
      /*
        cannot undo from submitted state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
  },
  [STATUS.CONFIRMED]: {
    [EVENT.SUBMIT]: {
      target: ({ current, event }: TransitionContext) => {
        const isSTMSubmittedStore =
          event.payload.admin?.role === "STM" &&
          "storeId" in event.payload &&
          event.payload.storeId;

        const isUserSubmittedStore =
          "user" in event.payload &&
          event.payload.user &&
          "storeId" in event.payload &&
          event.payload.storeId;

        if (isSTMSubmittedStore || isUserSubmittedStore) {
          return {
            ...current,
            status: STATUS.SUBMITTED,
            receivedApprovals: excludeSubmittedPayloads({ event, current }),
          };
        }

        return {
          ...current,
          status: STATUS.CONFIRMED,
        };
      },
      /*
        1. USER and STM can't re-submit service
       */
      guard: ({ event }: TransitionContext) => {
        const isSTM = event.payload.admin?.role === "STM";
        const isUser = "user" in event.payload && event.payload.user;

        return !(isSTM || isUser) ? "SUCCESS" : "UNAUTHORIZED";
      },
    },
    [EVENT.APPROVE_INSTORE_STORE]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve store from confirmed state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_INSTORE_TIME]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve time from confirmed state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_ONSITE_SERVICE]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve service from confirmed state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_ONSITE_TIME]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve time from confirmed state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
  },
  [STATUS.CANCELLED]: {
    [EVENT.SUBMIT]: {
      target: ({ current }: TransitionContext) => current,
      /*
        1. re-submission isn't allowed from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_INSTORE_STORE]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve store from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_INSTORE_TIME]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve time from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_ONSITE_SERVICE]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve service from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_ONSITE_TIME]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve time from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.APPROVE_ONSITE_ADDRESS]: {
      target: ({ current }: TransitionContext) => current,
      /*
        cannot approve address from cancelled state
      */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.COMPLETE]: {
      target: ({ current }: TransitionContext) => current,
      /* 
        cannot complete from cancelled state
        */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.REPORT_FAILURE]: {
      target: ({ current }: TransitionContext) => current,
      /*
          cannot report failure from cancelled state
        */
      guard: (_: TransitionContext) => "EVENT_NOT_POSSIBLE",
    },
    [EVENT.UNDO]: {
      target: ({ current }: TransitionContext) => undoFromLogs(current),
      /*
       1. only admins can undo cancellation, already guaranteed by type check
       2. logs at least two entries (one for cancellation, one for previous state)
       3. can only undo to previous state
      */
      guard: ({ current }: TransitionContext) =>
        current.logs.length < 2 ? "EVENT_NOT_POSSIBLE" : "SUCCESS",
    },
  },
  [STATUS.COMPLETED]: {
    [EVENT.UNDO]: {
      target: ({ current }: TransitionContext) => undoFromLogs(current),
      /*
       1. only admins can undo completion, already guaranteed by type check
       2. logs at least two entries (one for completion, one for previous state)
       3. can only undo to previous state
      */
      guard: ({ current }: TransitionContext) =>
        current.logs.length < 2 ? "EVENT_NOT_POSSIBLE" : "SUCCESS",
    },
  },
  [STATUS.FAILED]: {
    [EVENT.UNDO]: {
      target: ({ current }: TransitionContext) => undoFromLogs(current),
      /*
       1. only admins can undo failure, already guaranteed by type check
       2. logs at least two entries (one for failure, one for previous state)
       3. can only undo to previous state
      */
      guard: ({ current }: TransitionContext) =>
        current.logs.length < 2 ? "EVENT_NOT_POSSIBLE" : "SUCCESS",
    },
  },
};

export function stateMachine(current: Reservation, event: Event): Reservation {
  const statusTransitions = machine[current.status as STATUS];
  const transition = statusTransitions?.[event.type];

  // No valid transition exists for this status/event combination
  if (!transition) {
    return { ...current, transitionStatus: "EVENT_NOT_POSSIBLE" };
  }

  const context: TransitionContext = { current, event };
  const guardResult = transition.guard(context);

  // Guard failed - return current state with the failure reason
  if (guardResult !== "SUCCESS") {
    return { ...current, transitionStatus: guardResult };
  }

  // Guard passed - apply the transition target to get the new state
  const nextState = transition.target(context);
  return { ...nextState, transitionStatus: "SUCCESS" };
}
