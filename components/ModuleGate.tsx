"use client";

import { type ReactNode, useEffect } from "react";

import { getRoleFromToken } from "@/lib/auth";
import { useEntitlements } from "@/lib/moduleClaims";
import { announceModuleOff } from "@/lib/moduleOff";
import { MINTY_MODULE_URL } from "@/lib/mintyUrls";
import { useClientValue } from "@/lib/useClientValue";

/**
 * "Access Denied" - Minty's own refusal page, rendered here, for somebody with no role on the
 * company: Module & Subscription would refuse them too, so the only way on is the entity list.
 *
 * A MEMBER of a company without the module is not sent here any more (owner, 2026-12-04): they get
 * ModuleOffDialog - "Your free trial has ended" or "Payment Request is switched off", with
 * Subscribe (Module & Subscription) and Company list - the one refusal this app and Petty Cash share,
 * for a page opened and an action refused alike. The "Module not active" page that did it is gone.
 */

function LockIcon({ className }: { className: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
      />
    </svg>
  );
}

function ArrowLeftIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
}

export function AccessDenied() {
  const title = "Access Denied";
  const entityListUrl = `${MINTY_MODULE_URL}/entity`;

  return (
    <div className="flex min-h-dvh min-h-screen flex-col bg-surface-sunk">
      <div className="relative flex flex-shrink-0 items-center justify-center px-4 py-3">
        <h1 className="text-lg font-semibold text-text-secondary">{title}</h1>
      </div>

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-16">
        <div className="flex flex-col items-center gap-8 p-5">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-status-danger-bg text-status-danger-ink shadow-inner">
            <LockIcon className="h-10 w-10" />
          </div>

          <h2 className="text-2xl font-bold text-text-primary">{title}</h2>

          <p className="max-w-sm text-center text-text-secondary">
            You don&apos;t have permission to view this page. Please contact your administrator or
            go back to the entity list.
          </p>
        </div>

        <div className="mt-6 flex w-full max-w-md flex-col gap-3">
          <a
            href={entityListUrl}
            className="flex w-full items-center justify-center gap-2 rounded-xl py-3 font-medium text-action-on-primary shadow-md bg-action-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
          >
            <ArrowLeftIcon />
            <span>Back to Entity List</span>
          </a>
        </div>
      </main>
    </div>
  );
}

/**
 * Wrap a Payment Request screen so it renders only for an entity that has the module.
 *
 * `useEntitlements` is what decides, and its two-stage answer is the reason there is no
 * flash of the wrong thing in either direction: the JWT's `billing_enabled` claim is read
 * synchronously for the first paint, then `/auth/entitlements` confirms it from the
 * database. A company that genuinely lacks the module carries `false` in the token, so its
 * screens never paint - and the dialog follows the database's answer; a company that has it
 * never sees a refusal at all, because the claim defaults to TRUE when missing or unreadable.
 *
 * That default is deliberate and worth keeping: a stale or claim-less token must not lock
 * a paying customer out of a module they own. This gate is a signpost for the ordinary
 * case, not the security boundary — the boundary is the backend, which checks entity
 * membership and entitlements on every call regardless of what this decides.
 */
export function ModuleGate({ children }: { children: ReactNode }) {
  const { billingEnabled, billingOffReason, settled } = useEntitlements();

  // WHICH refusal, and it is not the same question as whether to refuse. A member of a company
  // without Payment Request gets ModuleOffDialog (owner, 2026-12-04), with the way to Module &
  // Subscription; somebody with no role on the company at all gets "Access Denied", because that
  // tab would refuse them too and sending them there is a dead end.
  //
  // The role claim answers it: Minty stamps "" for a user with no `user_entity` row (see
  // `_resolve_user_entity_role`). Read through useClientValue rather than during render — it
  // comes from a cookie, and reading cookies while rendering makes the server and client
  // disagree.
  //
  // `undefined` is the server snapshot and means "not read yet", which is NOT the same as the
  // `null` / "" the token carries for no role: guessing between them for one frame shows the
  // wrong refusal to the wrong person.
  const role = useClientValue<string | null | undefined>(getRoleFromToken, undefined);
  const member = Boolean((role ?? "").trim());

  // The dialog only once the database has answered (or could not be asked): a token that says
  // no is a hint, and the database may still say yes. Its reason says trial ended or switched off.
  useEffect(() => {
    if (!billingEnabled && settled && member) announceModuleOff(billingOffReason ?? "module_off");
  }, [billingEnabled, settled, member, billingOffReason]);

  if (billingEnabled) return <>{children}</>;
  if (role === undefined) return null;
  return member ? null : <AccessDenied />;
}
