export const enum Events {
  TIME_UPDATED = "TIME_UPDATED",
  STORE_UPDATED = "STORE_UPDATED",
  ADDRESS_UPDATED = "ADDRESS_UPDATED",
  SERVICE_UPDATED = "SERVICE_UPDATED",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED",
}

export type TimePayload = {
  time: string;
  actor: {
    id: string;
    role: "USER" | "ECM" | "STM";
  };
  reservationType: "INSTORE" | "ONSITE";
};

export type StorePayload = {
  storeId: string;
  actor: {
    id: string;
    role: "USER" | "ECM" | "STM";
  };
  reservationType: "INSTORE" | "ONSITE";
};

export type AddressPayload = {
  address: string;
  actor: {
    id: string;
    role: "USER" | "ECM" | "STM";
  };
  reservationType: "INSTORE" | "ONSITE";
};

export type ServicePayload = {
  service: string;
  actor: {
    id: string;
    role: "ECM";
  };
  reservationType: "INSTORE" | "ONSITE";
};

export type CompletedPayload = {
  reservationType: "INSTORE" | "ONSITE";
  actor: {
    id: string;
    role: "STM" | "ECM";
  };
  transactionDetails: string;
};

export type FailedPayload = {
  reason: string;
  reservationType: "INSTORE" | "ONSITE";
  actor: {
    id: string;
    role: "STM" | "ECM";
  };
};

export type CancelledPayload = {
  reservationType: "INSTORE" | "ONSITE";
  actor: {
    id: string;
    role: "ECM" | "STM";
  };
};

export type ReservationApprovalPayload = {};
export type ReservationCancelPayload = {};

export type ReservationCompletePayload = {};
export type ReservationFailurePayload = {
  reason: string;
};

export type TimeEventPayload = {
  type: Events.TIME_UPDATED;
  payload: TimePayload;
};
export type StoreEventPayload = {
  type: Events.STORE_UPDATED;
  payload: StorePayload;
};
export type AddressEventPayload = {
  type: Events.ADDRESS_UPDATED;
  payload: AddressPayload;
};
export type ServiceEventPayload = {
  type: Events.SERVICE_UPDATED;
  payload: ServicePayload;
};
export type CompletedEventPayload = {
  type: Events.COMPLETED;
  payload: CompletedPayload;
};
export type FailedEventPayload = {
  type: Events.FAILED;
  payload: FailedPayload;
};
export type CancelledEventPayload = {
  type: Events.CANCELLED;
  payload: CancelledPayload;
};

export type EventPayload =
  | TimeEventPayload
  | StoreEventPayload
  | AddressEventPayload
  | ServiceEventPayload
  | CompletedEventPayload
  | FailedEventPayload
  | CancelledEventPayload;
