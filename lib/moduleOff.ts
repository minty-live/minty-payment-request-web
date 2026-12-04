/**
 * Payment Request switched off mid-session (known gap 2026-12-02; Petty Cash's twin,
 * minty-petty-cash-web lib/moduleOff.ts): minty-payment-request-api refuses every company call
 * with 403 `code: "module_off"` and a `reason` - `"trial_ended"` (the free trial is over: expired
 * by subscription-api's hourly pass, or past `trial_end` and certain to be) or `"module_off"`
 * (cancelled, never subscribed, switched off).
 *
 * The API client (lib/api.ts) records the first such refusal here, and ModuleGate does for a
 * trial the entitlements say has ended; ModuleOffDialog (root layout) then says why, with the one
 * way on - the hub's Module & Subscription tab - and the error toasts the screens would have
 * shown for it, and for every call after it, are dropped (components/Toast.tsx).
 */

export const MODULE_OFF_CODE = "module_off";

export type ModuleOffReason = "trial_ended" | "module_off";

/** A 403 from the API's module gate. */
export function isModuleOff(status: number, body: unknown): boolean {
  return (
    status === 403 &&
    !!body &&
    typeof body === "object" &&
    (body as { code?: unknown }).code === MODULE_OFF_CODE
  );
}

let current: ModuleOffReason | null = null;
const listeners = new Set<() => void>();

/** Record why (the first one wins) and tell the dialog. */
export function announceModuleOff(reason: unknown): void {
  if (current !== null) return;
  current = reason === "trial_ended" ? "trial_ended" : "module_off";
  listeners.forEach((listener) => listener());
}

/** The refusal's reason, from its body. */
export function reasonOf(body: unknown): unknown {
  return body && typeof body === "object" ? (body as { reason?: unknown }).reason : undefined;
}

/** Why Payment Request is off, or null while it is on - `useSyncExternalStore`'s snapshot. */
export function moduleOffReason(): ModuleOffReason | null {
  return current;
}

export function subscribeModuleOff(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function _resetModuleOffForTests(): void {
  current = null;
  listeners.clear();
}
