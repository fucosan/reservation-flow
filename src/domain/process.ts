import { stateMachine } from "./machine";
import { Reservation } from "./reservation";
import { Event } from "./event";

export function process(current: Reservation, event: Event) {
  // TODO payload validation

  const newStatus = stateMachine(current, event);
  const newReservation = {
    ...current,
    status: newStatus,
  };

  // Side effects, logging, etc. can be handled here
  return newReservation;
}
