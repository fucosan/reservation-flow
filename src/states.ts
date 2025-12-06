import { ReservationState } from "./reservationTransition";
import { EventPayload } from "./event";
import { Failure } from "./reservationTransition";

export const enum ReservationType {
  INSTORE = "INSTORE",
  ONSITE = "ONSITE",
}

export type time = {
  start: string;
  end: string;
};

export type MultiProposalState<T> = {
  current: T | null;
  proposed: T[];
};

export type SingleProposalState<T> = {
  current: T | null;
  proposed: T | null;
};

export type States = {
  status: ReservationState;
  reservationType: ReservationType;
  time: MultiProposalState<time>;
  store: SingleProposalState<string>;
  address: SingleProposalState<string>;
  service: SingleProposalState<string>;
  meta: {
    requiredApprovals: string[];
    recievedApprovals: string[];
    transitionStatus: Failure | "SUCCESS" | null;
  };
};

export type TransitionContext = {
  current: States;
  event: EventPayload;
};
