/**
 * We can group these events by the type of action they represent.
 *
 * Progress Events (Moving forward):
 *   - APPROVE: Moves from Submitted → Confirmed.
 *   - COMPLETE: Moves from Confirmed → Completed.
 *
 * Modification Events (The Loop):
 *   -  Moves from ChangeRequest back to Confirmed.
 *
 * Termination Events (Stopping):
 *   - CANCEL: Moves active states to Cancelled.
 *   - REPORT_FAILURE: Moves active states to Failed.
 */

export type ApprovalType = "STORE" | "TIME" | "SERVICE" | "ADDRESS";

export const enum APPROVAL_TYPE {
  STORE = "STORE",
  TIME = "TIME",
  SERVICE = "SERVICE",
  ADDRESS = "ADDRESS",
}

export type Admin = {
  adminId: string;
  name: string;
  role: "SPA" | "ECM" | "STM";
};
export type User = {
  id: string;
  name: string;
};

interface ApprovalInstoreStoreData {
  admin: Admin;
  storeId: string;
  notes?: string;
}

interface ApprovalInstoreTimeData {
  admin: Admin;
  storeId?: string;
  time: string;
  notes?: string;
}

interface ApprovalOnsiteServiceData {
  admin: Admin;
  service: string;
  notes?: string;
}

interface ApprovalOnsiteTimeData {
  admin: Admin;
  service?: string;
  address?: string;
  time: string;
  notes?: string;
}

interface ApprovalOnsiteAddressData {
  admin: Admin;
  service?: string;
  time?: string;
  address: string;
  notes?: string;
}

interface submitData {
  admin?: Admin;
  user?: User;
  storeId?: string;
  service?: string;
  time?: string;
  address?: string;
  notes?: string;
}

interface FailureData {
  admin: Admin;
  reason: string;
}
export const enum EVENT {
  SUBMIT = "SUBMIT",
  APPROVE_INSTORE_TIME = "APPROVE.INSTORE.TIME",
  APPROVE_INSTORE_STORE = "APPROVE.INSTORE.STORE",
  APPROVE_ONSITE_SERVICE = "APPROVE.ONSITE.SERVICE",
  APPROVE_ONSITE_TIME = "APPROVE.ONSITE.TIME",
  APPROVE_ONSITE_ADDRESS = "APPROVE.ONSITE.ADDRESS",
  APPROVE_ONSITE = "APPROVE_ONSITE",
  COMPLETE = "COMPLETE",
  CANCEL = "CANCEL",
  REPORT_FAILURE = "REPORT_FAILURE",
  UNDO = "UNDO",
}

export type Event =
  | { type: EVENT.SUBMIT; payload: submitData } // No data needed
  | {
      type: EVENT.APPROVE_INSTORE_STORE;
      reservationType: "INSTORE";
      approvalType: "STORE";
      payload: ApprovalInstoreStoreData;
    }
  | {
      type: EVENT.APPROVE_INSTORE_TIME;
      reservationType: "INSTORE";
      approvalType: "TIME";
      payload: ApprovalInstoreTimeData;
    }
  | {
      type: EVENT.APPROVE_ONSITE_SERVICE;
      reservationType: "ONSITE";
      approvalType: "SERVICE";
      payload: ApprovalOnsiteServiceData;
    }
  | {
      type: EVENT.APPROVE_ONSITE_TIME;
      reservationType: "ONSITE";
      approvalType: "TIME";
      payload: ApprovalOnsiteTimeData;
    }
  | {
      type: EVENT.APPROVE_ONSITE_ADDRESS;
      reservationType: "ONSITE";
      approvalType: "ADDRESS";
      payload: ApprovalOnsiteAddressData;
    }
  | { type: EVENT.COMPLETE; payload: { admin: Admin } } // No data needed
  | { type: EVENT.CANCEL; payload: { reason: string; admin: Admin } }
  | { type: EVENT.REPORT_FAILURE; payload: FailureData }
  | { type: EVENT.UNDO; payload: { admin: Admin } };
