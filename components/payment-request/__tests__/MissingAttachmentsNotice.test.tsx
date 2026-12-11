// Some attachments didn't upload (the user, 2026-12-11): every member sees the notice on every
// company page until the files are uploaded again; Close hides it until the next page load.
// (components/payment-request/MissingAttachmentsNotice.tsx, POST /bills/attachments-missing/)

import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MissingAttachmentsNotice } from "@/components/payment-request/MissingAttachmentsNotice";
import { unsignedToken } from "@/lib/__fixtures__/tokens";
import { setAuth } from "@/lib/auth";
import { announceAttachmentsChanged } from "@/lib/uploadAttachments";

const ENTITY_ID = "360812e1-9f3a-4c21-8e5b-1a2b3c4d5e6f";
const nav = vi.hoisted(() => ({ pathname: "/entity/360812e1/olive-and-vine/payment-request" }));
vi.mock("next/navigation", () => ({
  useParams: () => ({ ref: "360812e1", slug: "olive-and-vine" }),
  usePathname: () => nav.pathname,
}));

const fetchMock = vi.fn<typeof fetch>();
let missing: { id: string; reference: string }[] = [];

beforeEach(() => {
  missing = [];
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (input, init) => {
    if (
      new URL(String(input)).pathname.endsWith("/bills/attachments-missing/") &&
      init?.method === "POST"
    ) {
      return new Response(JSON.stringify(missing), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  setAuth(unsignedToken({ role: "viewer", system_role: "normal" }), ENTITY_ID, "Olive & Vine");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const notice = () => screen.findByRole("alertdialog", { name: "Files didn't upload" });

describe("the missing-attachments notice", () => {
  it("names the request and links to its upload", async () => {
    missing = [{ id: "bill-a", reference: "MBIREB-222813101226" }];
    render(<MissingAttachmentsNotice />);

    const shown = await notice();
    expect(shown).toHaveTextContent(
      "Some attachments didn't upload for MBIREB-222813101226. Click here to upload them again.",
    );
    expect(
      within(shown).getByRole("link", { name: "Click here to upload them again." }),
    ).toHaveAttribute(
      "href",
      "/entity/360812e1/olive-and-vine/payment-request/MBIREB-222813101226?upload=1",
    );
  });

  it("lists several requests, each a link", async () => {
    missing = [
      { id: "bill-b", reference: "PR-0001" },
      { id: "bill-c", reference: "PR-0002" },
    ];
    render(<MissingAttachmentsNotice />);

    const shown = await notice();
    expect(within(shown).getByRole("link", { name: "PR-0001" })).toBeInTheDocument();
    expect(within(shown).getByRole("link", { name: "PR-0002" })).toBeInTheDocument();
  });

  it("shows nothing when every file arrived", async () => {
    render(<MissingAttachmentsNotice />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("Close hides it until the next page load, even on other pages", async () => {
    missing = [{ id: "bill-d", reference: "PR-0004" }];
    const { rerender } = render(<MissingAttachmentsNotice />);
    await userEvent.click(within(await notice()).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    nav.pathname = "/entity/360812e1/olive-and-vine/payment-request/PR-0009";
    rerender(<MissingAttachmentsNotice />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks again after an upload, and shows a request that just went missing", async () => {
    render(<MissingAttachmentsNotice />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    missing = [{ id: "bill-e", reference: "PR-0005" }];
    act(() => announceAttachmentsChanged());

    expect(await notice()).toHaveTextContent("PR-0005");
  });
});
