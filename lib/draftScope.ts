"use client";

/**
 * Auto-saved drafts (`@minty/shared/drafts`, the owner's decisions doc L1, 2026-11-20) were taken
 * off every bill form on 2026-12-11 (the user: each Add Payment is a new payment). Copies the
 * forms kept in a browser before then are still removed by an explicit sign-out
 * (`components/ui/sidebarHost.ts` `endSession`), which needs this scope.
 */

import { draftScopeFromToken, type DraftScope } from "@minty/shared/drafts";

import { getAuth } from "@/lib/auth";

/** The signed-in person and company (the token's `user_id`, `entity_id`), or null: no drafts. */
export function currentDraftScope(): DraftScope | null {
  return draftScopeFromToken(getAuth()?.token);
}
