/**
 * Focus a field by id for a refused Confirm (owner, 2026-12-04): the cursor goes to the first
 * problem, and a picker that opens on focus (the supplier's) stays CLOSED, so its list does not
 * cover the error lines under the fields below. Tabbing in or clicking still opens it: a picker
 * reads `data-quiet-focus` in its onFocus and leaves its list shut while it is set.
 */
export function focusField(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.dataset.quietFocus = "1";
  el.focus();
  delete el.dataset.quietFocus;
}
