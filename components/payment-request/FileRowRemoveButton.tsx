"use client";

/**
 * A file row's × (Add Payment's invoices, Upload Invoice Attachment, a bank slip's saved and
 * staged files). The user, 2026-12-11: a 20px `close` in a 32px square, inside a 44x44 tap area
 * (frontend rules: tap targets >= 44x44). The square has no background until hovered, then greys;
 * it also carries the keyboard's focus ring. Petty Cash's receipt row draws the same ×.
 *
 * Placed so the square sits where the old 32px button did: on a phone, pinned 8px from the row's
 * right edge (the row's `pr-11` keeps the name clear of it); from `sm`, in the row's flow, with
 * negative margins so the row is no taller than before.
 */
export function FileRowRemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group absolute right-0.5 top-1/2 flex h-11 w-11 shrink-0 -translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline-none sm:static sm:-my-1.5 sm:-mr-1.5 sm:translate-y-0"
    >
      <span
        className="flex h-8 w-8 items-center justify-center rounded-md text-text-muted transition-colors group-hover:bg-state-hover group-hover:text-text-secondary group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-border-focus"
        aria-hidden
      >
        <span className="material-symbols-outlined text-[20px] leading-none">close</span>
      </span>
    </button>
  );
}
