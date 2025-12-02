export type Status =
  | "Submitted" // Initial state
  | "Confirmed" // Central active state (Loop back here after changes)
  | "Cancelled" // Terminal (fail/user quit)
  | "Completed" // Terminal (success)
  | "Failed"; // Terminal (system error)

export const enum STATUS {
  SUBMITTED = "Submitted",
  CONFIRMED = "Confirmed",
  CANCELLED = "Cancelled",
  COMPLETED = "Completed",
  FAILED = "Failed",
}
