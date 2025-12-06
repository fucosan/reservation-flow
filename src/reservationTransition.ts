import { Events } from "./event";
import { TransitionContext } from "./states";

export const enum ReservationState {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  CANCELLED = "CANCELLED",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}
export const enum Failure {
  UNAUTHORIZED = "UNAUTHORIZED",
  INVALID_RESERVATION_TYPE = "INVALID_RESERVATION_TYPE",
  EVENT_NOT_POSSIBLE = "EVENT_NOT_POSSIBLE",
  REQUIRE_APPROVALS_NOT_MET = "REQUIRE_APPROVALS_NOT_MET",
}

export type TransitionItem = {
  target: (context: TransitionContext) => ReservationState;
  guard: (context: TransitionContext) => Failure | "SUCCESS";
};
export type StateTransitions = Partial<Record<Events, TransitionItem>>;

export type Transition = Partial<Record<ReservationState, StateTransitions>>;

export const transition: Transition = {
  [ReservationState.PENDING]: {
    [Events.TIME_UPDATED]: {
      target: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role === "USER") {
          return ReservationState.PENDING;
        } else {
          return ReservationState.APPROVED;
        }
      },
      guard: ({ current, event }: TransitionContext) => {
        const reservationType = event.payload.reservationType;
        if (reservationType === "INSTORE" && current.store.current === null) {
          return Failure.REQUIRE_APPROVALS_NOT_MET;
        }

        if (reservationType === "ONSITE" && current.service.current === null) {
          return Failure.REQUIRE_APPROVALS_NOT_MET;
        }
        return "SUCCESS";
      },
    },
    [Events.STORE_UPDATED]: {
      target: ({}: TransitionContext) => ReservationState.APPROVED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "ECM") return Failure.UNAUTHORIZED;

        const reservationType = event.payload.reservationType;
        if (reservationType !== "INSTORE")
          return Failure.INVALID_RESERVATION_TYPE;
        return "SUCCESS";
      },
    },
    [Events.SERVICE_UPDATED]: {
      target: ({}: TransitionContext) => ReservationState.APPROVED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "ECM") return Failure.UNAUTHORIZED;

        const reservationType = event.payload.reservationType;
        if (reservationType !== "ONSITE")
          return Failure.INVALID_RESERVATION_TYPE;
        return "SUCCESS";
      },
    },
    [Events.ADDRESS_UPDATED]: {
      target: ({ event }: TransitionContext) => ReservationState.PENDING,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "USER") return Failure.UNAUTHORIZED;
        const reservationType = event.payload.reservationType;
        if (reservationType !== "ONSITE")
          return Failure.INVALID_RESERVATION_TYPE;
        return "SUCCESS";
      },
    },

    [Events.CANCELLED]: {
      target: ({}: TransitionContext) => ReservationState.CANCELLED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role === "USER") return Failure.UNAUTHORIZED;
        return "SUCCESS";
      },
    },
  },

  // STATUS APPROVED
  [ReservationState.APPROVED]: {
    [Events.TIME_UPDATED]: {
      target: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "USER") {
          return ReservationState.APPROVED;
        } else {
          return ReservationState.PENDING;
        }
      },
      guard: ({}: TransitionContext) => "SUCCESS",
    },
    [Events.STORE_UPDATED]: {
      target: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "ECM") {
          return ReservationState.APPROVED;
        } else {
          return ReservationState.PENDING;
        }
      },
      guard: ({ event }: TransitionContext) => {
        const reservationType = event.payload.reservationType;
        if (reservationType !== "INSTORE")
          return Failure.INVALID_RESERVATION_TYPE;
        return "SUCCESS";
      },
    },
    [Events.SERVICE_UPDATED]: {
      target: ({ event }: TransitionContext) => ReservationState.APPROVED,
      guard: ({ event }: TransitionContext) => {
        const reservationType = event.payload.reservationType;
        if (reservationType !== "ONSITE")
          return Failure.INVALID_RESERVATION_TYPE;
        const role = event.payload.actor.role;
        if (role !== "ECM") return Failure.UNAUTHORIZED;
        return "SUCCESS";
      },
    },
    [Events.ADDRESS_UPDATED]: {
      target: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role !== "USER") {
          return ReservationState.APPROVED;
        } else {
          return ReservationState.PENDING;
        }
      },
      guard: ({ event }: TransitionContext) => {
        const reservationType = event.payload.reservationType;
        if (reservationType !== "ONSITE")
          return Failure.INVALID_RESERVATION_TYPE;
        return "SUCCESS";
      },
    },
    [Events.COMPLETED]: {
      target: ({}: TransitionContext) => ReservationState.COMPLETED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role === "USER") return Failure.UNAUTHORIZED;
        return "SUCCESS";
      },
    },
    [Events.FAILED]: {
      target: ({}: TransitionContext) => ReservationState.FAILED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role === "USER") return Failure.UNAUTHORIZED;
        return "SUCCESS";
      },
    },
    [Events.CANCELLED]: {
      target: ({}: TransitionContext) => ReservationState.CANCELLED,
      guard: ({ event }: TransitionContext) => {
        const role = event.payload.actor.role;
        if (role === "USER") return Failure.UNAUTHORIZED;
        return "SUCCESS";
      },
    },
  },
};

export function transitionReservation({ current, event }: TransitionContext) {
  const stateTransitions = transition[current.status];

  if (!stateTransitions) {
    return {
      ...current,
      meta: {
        ...current.meta,
        transitionStatus: Failure.EVENT_NOT_POSSIBLE,
      },
    };
  }

  const transitionItem = stateTransitions[event.type];
  if (!transitionItem) {
    return {
      ...current,
      meta: {
        ...current.meta,
        transitionStatus: Failure.EVENT_NOT_POSSIBLE,
      },
    };
  }

  const guardResult = transitionItem.guard({ current, event });
  if (guardResult !== "SUCCESS") {
    return {
      ...current,
      meta: {
        ...current.meta,
        transitionStatus: guardResult,
      },
    };
  }

  const newState = transitionItem.target({ current, event });

  return {
    ...current,
    status: newState,
    meta: {
      ...current.meta,
      transitionStatus: "SUCCESS",
    },
  };
}
