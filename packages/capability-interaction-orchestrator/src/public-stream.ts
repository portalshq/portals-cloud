/** Public, shareable projection of interaction state — the pieces an app's
 *  SSE/feed layer may expose to every connected viewer. Viewer-supplied text
 *  and per-actor state never appear here. */
import type { InputWindow } from "./types.js";

/** Submission statuses that still occupy an admission slot. */
export const PENDING_SUBMISSION_STATUSES = [
  "received",
  "moderating",
  "awaiting_entitlement",
  "eligible",
  "selected",
  "executing",
] as const;

/** Pending plus fulfilled — the statuses that consume a per-window
 *  submission allowance. Rejected and terminal states never burn it. */
export const WINDOW_ALLOWANCE_STATUSES = [...PENDING_SUBMISSION_STATUSES, "fulfilled"] as const;

/** Event types safe to fan out to the public audience stream. */
export const PUBLIC_EVENT_TYPES: ReadonlySet<string> = new Set([
  "choice_opened",
  "choice_resolved",
  "choice_tally_updated",
  "feedback_opened",
  "guide_opened",
  "reaction_recorded",
  "window_state_changed",
]);

/** SSE-ready snapshot of one open window for a late-joining client. */
export function windowSnapshotFrame(
  window: InputWindow,
  tally?: Record<string, number>,
): { eventType: "window_snapshot"; windowId: string; data: Record<string, unknown> } {
  return {
    eventType: "window_snapshot",
    windowId: window.id,
    data: {
      kinds: window.allowedInputKinds,
      closesAt: window.closesAt,
      appMetadata: window.appMetadata,
      billingPolicy: window.billingPolicy,
      billingTerms: window.billingTerms ? { amountCredits: window.billingTerms.amountCredits } : null,
      ...(tally ? { tally } : {}),
    },
  };
}
