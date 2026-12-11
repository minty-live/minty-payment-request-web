// A supplier archived in Xero stops the publish (the user, 2026-12-11): the API answers 409
// `contact_archived` and the request's page shows one dialog - the sentence and OK - instead of an
// error toast. At 360, 768 and 1440.
//
// STUBBED - Next alone.

import { expect, test } from "@playwright/test";

import { billListItem } from "../lib/__fixtures__/bills";
import {
  expectNoSideScroll,
  handoff,
  pagesOf,
  requireNextOnly,
  stubApi,
  stubCredentials,
  stubFlaskHub,
} from "./helpers";

const creds = () => stubCredentials();
const SENTENCE =
  "Young Bros Transport is archived in Xero, so this wasn't published. Restore it in Xero, or pick another contact, then publish again.";

test.beforeEach(async ({ page }) => {
  await requireNextOnly();
  await stubFlaskHub(page);
  await stubApi(page, {
    bills: [
      billListItem({
        id: "b-1",
        reference: "PR-0001",
        contact: "Young Bros Transport",
        status: "submitted",
        amount_due: "6000.00",
      }),
    ],
    extra: {
      "/bills/b-1/publish/": {
        status: 409,
        body: {
          detail: SENTENCE,
          code: "contact_archived",
          contact: { id: "c-1", name: "Young Bros Transport" },
        },
      },
    },
  });
});

for (const width of [360, 768, 1440]) {
  test(`at ${width}px, an archived supplier opens the dialog, not a toast`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await handoff(page, creds(), pagesOf(creds()).request("b-1", "PR-0001"));
    await expect(page.getByText("Young Bros Transport").first()).toBeVisible();

    await page.getByRole("button", { name: "More payment actions" }).click();
    await page.getByRole("menuitem", { name: "Publish" }).click();
    await page.waitForTimeout(800);
    if (process.env.E2E_SHOTS)
      await page.screenshot({ path: `${process.env.E2E_SHOTS}/${width}/pr-publish-archived.png` });

    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(SENTENCE);
    await expectNoSideScroll(page, width);
    await dialog.getByRole("button", { name: "OK" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
  });
}
