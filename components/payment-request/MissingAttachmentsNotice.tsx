"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { fetchMissingAttachments, type MissingAttachmentsBill } from "@/lib/api";
import { ATTACHMENTS_CHANGED } from "@/lib/uploadAttachments";
import { useCompanyPages } from "@/lib/useCompanyPages";

import { ConfirmDialog } from "./ConfirmDialog";

/** Closed until the next page load: kept for the tab's life, gone on a reload. */
const closed = new Set<string>();

/**
 * Some attachments didn't upload (the user, 2026-12-11): every member of the company sees this on
 * every page until the files are uploaded again (`POST /bills/attachments-missing/`,
 * `bills/services/expected_files.py`). Each request links to its page with its upload dialog
 * open (`?upload=1`). Close hides it until the next page load. Asked again on every address and
 * after any upload (`ATTACHMENTS_CHANGED`). On minty-web's `ConfirmDialog`.
 */
export function MissingAttachmentsNotice() {
  const pages = useCompanyPages();
  const pathname = usePathname();
  const [bills, setBills] = useState<MissingAttachmentsBill[]>([]);

  const check = useCallback(() => {
    fetchMissingAttachments()
      .then((found) => setBills(found.filter((b) => !closed.has(b.id))))
      .catch((e) => console.error("Could not check for attachments that didn't upload:", e));
  }, []);

  useEffect(() => {
    check();
  }, [check, pathname]);

  useEffect(() => {
    window.addEventListener(ATTACHMENTS_CHANGED, check);
    return () => window.removeEventListener(ATTACHMENTS_CHANGED, check);
  }, [check]);

  const close = () => {
    for (const b of bills) closed.add(b.id);
    setBills([]);
  };

  if (bills.length === 0) return null;
  const link = (b: MissingAttachmentsBill, text: string) => (
    <Link
      href={`${pages.request(b.id, b.reference)}?upload=1`}
      onClick={close}
      className="font-semibold text-text-link underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
    >
      {text}
    </Link>
  );
  return (
    <ConfirmDialog
      open
      zIndex={430}
      title="Files didn't upload"
      acknowledgeOnly
      acknowledgeLabel="Close"
      onClose={close}
    >
      {bills.length === 1 ? (
        <>
          Some attachments didn&apos;t upload for {bills[0].reference}.{" "}
          {link(bills[0], "Click here to upload them again.")}
        </>
      ) : (
        <>
          <span className="block">
            Some attachments didn&apos;t upload for these payment requests. Click one to upload them
            again.
          </span>
          {bills.map((b) => (
            <span key={b.id} className="mt-2 block">
              {link(b, b.reference)}
            </span>
          ))}
        </>
      )}
    </ConfirmDialog>
  );
}
