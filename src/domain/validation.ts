import { Event } from "./event";
import { Reservation } from "./reservation";

export function authorizationValidation(event: Event) {
  switch (event.type) {
    case "SUBMIT":
      if (!event.payload?.user?.id) throw new Error("Invalid submitter");

      break;
    case "APPROVE":
      if (!event.payload.admin.adminId)
        throw new Error("Invalid admin for approval");
      break;

    case "COMPLETE":
      if (!event.payload.admin.adminId)
        throw new Error("Invalid admin for completion");
      break;

    case "CANCEL":

    case "REPORT_FAILURE":
      if (!event.payload.admin.adminId)
        throw new Error("Invalid admin for cancellation/failure");
      break;

    case "UNDO":
      if (!event.payload.admin.adminId)
        throw new Error("Invalid admin for undo");
      break;
  }
}

export function adminAuthorizationValidation(event: Event, adminId: string) {
  switch (event.type) {
    case "APPROVE":
      if (event.payload?.storeId && event.payload.admin.role === "STM") {
        throw new Error("STM admins cannot approve store-related approvals");
      }

      if (event.payload?.service && event.payload.admin.role === "ECM") {
        throw new Error("ECM admins cannot approve service-related approvals");
      }
      break;
  }
}

export function reservationTypeValidation(
  reservation: Reservation,
  event: Event
) {
  switch (reservation.type) {
    case "IN_STORE":
      if (event.type === "SUBMIT") {
        // store should be either in payload or already approved
        if (
          !event.payload.storeId &&
          !reservation.receivedApprovals.includes("STORE")
        )
          throw new Error("STORE approval required for IN_STORE reservation");
      }

      if (event.type === "APPROVE") {
        // store should be in payload or already approved
        if (
          !event.payload.storeId &&
          !reservation.receivedApprovals.includes("STORE")
        )
          throw new Error("STORE approval required for IN_STORE reservation");
      }

      break;
    case "ON_SITE":
      if (event.type === "SUBMIT") {
        // service, time, address should be either in payload or already approved
        if (
          !event.payload.service &&
          !reservation.receivedApprovals.includes("SERVICE")
        )
          throw new Error("SERVICE approval required for ON_SITE reservation");
      }
      if (event.type === "APPROVE") {
        // service, time, address should be either in payload or already approved
        if (
          !event.payload.service &&
          !reservation.receivedApprovals.includes("SERVICE")
        )
          throw new Error("SERVICE approval required for ON_SITE reservation");
      }
      break;

    case "DELIVERY":
    // Not yet implemented
    default:
      // No specific validation for DELIVERY at this time
      break;
  }
}

export function orderApproveValidation(reservation: Reservation, event: Event) {
  switch (event.type) {
    case "APPROVE":
      if (reservation.type === "IN_STORE") {
        if (
          event.payload.time &&
          !reservation.receivedApprovals.includes("STORE")
        ) {
          throw new Error("STORE approval required before TIME approval");
        }
      }

      if (reservation.type === "ON_SITE") {
        if (
          event.payload.time &&
          !reservation.receivedApprovals.includes("SERVICE")
        ) {
          throw new Error("SERVICE approval required before TIME approval");
        }
      }
      break;
  }
}
