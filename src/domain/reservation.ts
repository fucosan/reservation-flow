import { Admin, ApprovalType, User } from "./event";
import { Status } from "./state";
import { Failure } from "./machine";
export type ReservationType = "IN_STORE" | "ON_SITE" | "DELIVERY";

export type Reservation = {
  id: string;
  type: ReservationType;
  status: Status;
  requiredApprovals: ApprovalType[];
  receivedApprovals: Set<ApprovalType>;
  logs: {
    timestamp: string;
    message: string;
    admin?: Admin;
    user?: User;
    receivedApprovals?: ApprovalType[];
  }[];
  transitionStatus?: Failure | "SUCCESS";
};

export function getRequirementsForReservationType(
  type: ReservationType
): ApprovalType[] {
  switch (type) {
    case "IN_STORE":
      return ["STORE", "TIME"];
    case "ON_SITE":
      return ["SERVICE", "TIME", "ADDRESS"];
    case "DELIVERY":
      return ["ADDRESS"];
    default:
      return [];
  }
}
