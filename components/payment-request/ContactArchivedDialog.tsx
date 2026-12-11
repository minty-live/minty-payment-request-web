"use client";

import { ConfirmDialog } from "./ConfirmDialog";

/**
 * The publish refused because the bill's supplier is archived in Xero (the user, 2026-12-11;
 * `contactArchivedOf` in lib/api.ts): the API's sentence and OK, nothing else - nothing was sent.
 * On minty-web's `ConfirmDialog` (owner, 2026-11-17), above the page and its forms (z 440).
 */
export function ContactArchivedDialog({
  sentence,
  onClose,
}: {
  /** The API's sentence; null keeps the dialog closed. */
  sentence: string | null;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      open={sentence !== null}
      zIndex={440}
      title="Not published"
      acknowledgeOnly
      onClose={onClose}
    >
      {sentence}
    </ConfirmDialog>
  );
}
