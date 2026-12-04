"use client";

import { createPortal } from "react-dom";
import { useEffect, useSyncExternalStore } from "react";
import { ConfirmDialog } from "@/features/subscription/components/ConfirmDialog";
import { pushAppScrollLock } from "@/lib/appScrollRoot";
import { getAuthSnapshot } from "@/lib/auth";
import { hubSettingsUrl, leaveTo, MINTY_MODULE_URL } from "@/lib/mintyUrls";
import { moduleOffReason, subscribeModuleOff } from "@/lib/moduleOff";

const noAuth = () => null;
const noReason = () => null;

/**
 * Payment Request switched off mid-session (lib/moduleOff.ts; known gap 2026-12-02): minty-web's
 * question dialog (owner, 2026-11-17), which cannot be dismissed: Subscribe (to the
 * company's tab in the hub, where an ended trial reads "Trial Expired" beside Activate Subscription)
 * or Company list (owner, 2026-12-04 - for someone who cannot subscribe, a cashier say).
 * Mounted once, in the root layout; it shows on the first refusal and stays. ModuleGate opens it
 * too, for a page opened while the module is off - it replaced the "Module not active" page.
 * minty-petty-cash-web's ModuleOffDialog is its twin.
 */
export function ModuleOffDialog() {
  const reason = useSyncExternalStore(subscribeModuleOff, moduleOffReason, noReason);
  const auth = useSyncExternalStore(subscribeModuleOff, getAuthSnapshot, noAuth);
  const open = reason !== null && Boolean(auth?.entityId);

  useEffect(() => {
    if (!open) return;
    return pushAppScrollLock();
  }, [open]);

  if (!open || !auth || typeof document === "undefined") return null;

  const stay = () => undefined; // it cannot be dismissed: Escape and the backdrop do nothing
  // accounts-api's company list hand-off
  const toCompanyList = () => leaveTo(`${MINTY_MODULE_URL}/entity`);
  const trialEnded = reason === "trial_ended";
  return createPortal(
    <div className="relative z-[470]">
      <ConfirmDialog
        role="alertdialog"
        title={trialEnded ? "Your free trial has ended" : "Payment Request is switched off"}
        image="dont"
        entityName={auth.entityName || null}
        busy={false}
        backLabel="Company list"
        confirmLabel="Subscribe"
        confirmHref={hubSettingsUrl(auth.entityId, "modules")}
        onConfirm={stay}
        onBack={toCompanyList}
        onDismiss={stay}
      >
        <p>
          {trialEnded
            ? "This company's free trial of Payment Request has ended. Subscribe in Module & Subscription to keep using it - what you have saved is kept."
            : "Payment Request isn't switched on for this company. An admin can turn it on in Module & Subscription."}
        </p>
      </ConfirmDialog>
    </div>,
    document.body,
  );
}
