// The module gate (components/ModuleGate.tsx).
//
// Two separate questions, and the file keeps them apart on purpose: WHETHER to refuse
// (the entitlement) and WHICH refusal (a member of a company without the module gets
// ModuleOffDialog - the refusal Petty Cash shares, owner 2026-12-04, in place of the old "Module not
// active" page; somebody with no role at all gets "Access Denied", because Module & Subscription
// would refuse them too).
//
// Nothing here asserts the internal `resolved` flag, a null frame, or a render count - the
// pending useSyncExternalStore refactor changes exactly those.

import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AccessDenied, ModuleGate } from "@/components/ModuleGate";
import { ModuleOffDialog } from "@/components/ModuleOffDialog";
import { unsignedToken } from "@/lib/__fixtures__/tokens";
import { setAuth } from "@/lib/auth";
import { env } from "@/lib/env";
import { _resetModuleOffForTests, moduleOffReason } from "@/lib/moduleOff";

const ENTITY_ID = "360812e1-9f3a-4c21-8e5b-1a2b3c4d5e6f";
const ENTITY_NAME = "Olive & Vine";

const fetchMock = vi.fn<typeof fetch>();

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const gate = () =>
  render(
    <>
      <ModuleGate>
        <p>The payment requests</p>
      </ModuleGate>
      <ModuleOffDialog />
    </>,
  );

const page = () => screen.queryByText("The payment requests");
const refusal = (name: "Access Denied") => screen.queryByRole("heading", { level: 2, name });

beforeEach(() => {
  _resetModuleOffForTests();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  _resetModuleOffForTests();
});

describe("a company that has the module", () => {
  it("shows the page, and never the refusal", async () => {
    setAuth(unsignedToken({ billing_enabled: true, role: "admin" }), ENTITY_ID, ENTITY_NAME);
    fetchMock.mockResolvedValue(answer(200, { billing_enabled: true }));

    gate();

    expect(page()).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole("heading", { name: "Module not active" })).not.toBeInTheDocument();
    expect(refusal("Access Denied")).not.toBeInTheDocument();
  });

  it("shows the page for a claim-less token - a stale token must not lock a customer out", async () => {
    setAuth(unsignedToken({ role: "admin" }), ENTITY_ID, ENTITY_NAME);
    fetchMock.mockResolvedValue(answer(200, {}));

    gate();

    expect(page()).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByRole("heading", { name: "Module not active" })).not.toBeInTheDocument();
  });

  it("reveals the page when the database says yes to a token that said no", async () => {
    setAuth(unsignedToken({ billing_enabled: false, role: "admin" }), ENTITY_ID, ENTITY_NAME);
    fetchMock.mockResolvedValue(answer(200, { billing_enabled: true }));

    gate();

    await waitFor(() => expect(page()).toBeInTheDocument());
  });
});

describe("a member of a company without the module", () => {
  // 2026-12-04 (owner): the "Module not active" page is gone - a member gets ModuleOffDialog,
  // the one refusal Petty Cash and this app share, once the database has answered.
  beforeEach(() => {
    setAuth(
      unsignedToken({ billing_enabled: false, role: "shop_manager" }),
      ENTITY_ID,
      ENTITY_NAME,
    );
  });

  it("gets the switched-off dialog, and not the page", async () => {
    fetchMock.mockResolvedValue(
      answer(200, { billing_enabled: false, billing_off_reason: "module_off" }),
    );
    gate();

    expect(await screen.findByText("Payment Request is switched off")).toBeInTheDocument();
    expect(page()).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Module not active" })).not.toBeInTheDocument();
    expect(refusal("Access Denied")).not.toBeInTheDocument();
  });

  it("gets the trial-ended dialog when the trial is why", async () => {
    fetchMock.mockResolvedValue(
      answer(200, { billing_enabled: false, billing_off_reason: "trial_ended" }),
    );
    gate();

    expect(await screen.findByText("Your free trial has ended")).toBeInTheDocument();
  });

  it("is offered Module & Subscription, and the company list as the way out", async () => {
    fetchMock.mockResolvedValue(
      answer(200, { billing_enabled: false, billing_off_reason: "module_off" }),
    );
    gate();

    const go = await screen.findByRole("link", { name: "Subscribe" });
    expect(go.getAttribute("href")).toBe(
      `${env.ACCOUNTS_API_URL}/entity/${ENTITY_ID}/settings/modules`,
    );
    expect(screen.getByRole("button", { name: "Company list" })).toBeInTheDocument();
  });

  it("waits for the database before saying anything - a token that says no is only a hint", async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    gate();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(moduleOffReason()).toBeNull();
    expect(page()).not.toBeInTheDocument();
  });

  it("still says it is off when the database cannot be asked", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    gate();

    expect(await screen.findByText("Payment Request is switched off")).toBeInTheDocument();
  });
});

describe("somebody with no role on the company at all", () => {
  beforeEach(() => {
    // Minty stamps "" for a user with no user_entity row.
    setAuth(unsignedToken({ billing_enabled: false, role: "" }), ENTITY_ID, ENTITY_NAME);
    fetchMock.mockResolvedValue(answer(200, { billing_enabled: false }));
  });

  it("is told access is denied, not that a module is inactive", async () => {
    gate();

    expect(await waitFor(() => refusal("Access Denied"))).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Module not active" })).not.toBeInTheDocument();
  });

  it("is offered ONLY the way out - the subscription page would refuse them too", async () => {
    gate();

    await waitFor(() => expect(refusal("Access Denied")).toBeInTheDocument());
    expect(
      screen.queryByRole("link", { name: /Check subscription settings/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Entity List/ })).toBeInTheDocument();
  });

  it("is told to contact an administrator", async () => {
    gate();

    await waitFor(() => expect(refusal("Access Denied")).toBeInTheDocument());
    expect(screen.getByText(/contact your\s+administrator/)).toBeInTheDocument();
  });
});

describe("AccessDenied on its own", () => {
  it("heads the page Access Denied and offers only the way out", () => {
    setAuth(unsignedToken({ role: "" }), ENTITY_ID, ENTITY_NAME);

    render(<AccessDenied />);

    expect(screen.getByRole("heading", { level: 1, name: "Access Denied" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Access Denied" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Entity List/ })).toHaveAttribute(
      "href",
      `${env.ACCOUNTS_API_URL}/entity`,
    );
  });
});
