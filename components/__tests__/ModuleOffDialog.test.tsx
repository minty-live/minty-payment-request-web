// Payment Request switched off mid-session (known gap 2026-12-02; Petty Cash's twin shipped
// 2026-12-04): the API refuses every company call with 403 `code: module_off`. The first refusal
// opens one dialog with the way to Module & Subscription - no error toast per action - and a page
// opened after the trial ended (the live entitlements' `billing_off_reason`) opens the same dialog.

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ModuleGate } from "@/components/ModuleGate";
import { ModuleOffDialog } from "@/components/ModuleOffDialog";
import { ToastProvider, useToast } from "@/components/Toast";
import { unsignedToken } from "@/lib/__fixtures__/tokens";
import { fetchBills } from "@/lib/api";
import { setAuth } from "@/lib/auth";
import { env } from "@/lib/env";
import { _resetModuleOffForTests, moduleOffReason } from "@/lib/moduleOff";

const ENTITY = "7e3d3107-9f3a-4c21-8e5b-1a2b3c4d5e6f";
const fetchMock = vi.fn<typeof fetch>();

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const refuse = (reason: "trial_ended" | "module_off") =>
  answer(403, { detail: "Your Payment Request free trial has ended.", code: "module_off", reason });

type Show = ReturnType<typeof useToast>["showToast"];
const held: { show: Show } = { show: () => 0 };

function ToastGrab({ onReady }: { onReady: (show: Show) => void }) {
  const { showToast } = useToast();
  useEffect(() => onReady(showToast), [showToast, onReady]);
  return null;
}

function mount(children: React.ReactNode = null) {
  render(
    <ToastProvider>
      <ToastGrab onReady={(show) => (held.show = show)} />
      {children}
      <ModuleOffDialog />
    </ToastProvider>,
  );
}

beforeEach(() => {
  _resetModuleOffForTests();
  setAuth(unsignedToken({ billing_enabled: true, role: "admin" }), ENTITY, "MY");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  _resetModuleOffForTests();
});

describe("ModuleOffDialog", () => {
  it("stays hidden while Payment Request is on", () => {
    mount();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("says the trial ended and links to the company's Module & Subscription tab", async () => {
    fetchMock.mockResolvedValue(refuse("trial_ended"));
    mount();
    await act(async () => {
      await expect(fetchBills()).rejects.toMatchObject({ status: 403 });
    });

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByText("Your free trial has ended")).toBeInTheDocument();
    const go = screen.getByRole("link", { name: "Subscribe" });
    expect(go.getAttribute("href")).toBe(
      `${env.ACCOUNTS_API_URL}/entity/${ENTITY}/settings/modules`,
    );
  });

  it("offers the company list as the way out, for someone who cannot subscribe", async () => {
    const location = { ...window.location, href: "http://localhost:3020/" };
    vi.stubGlobal("location", location);
    fetchMock.mockResolvedValue(refuse("module_off"));
    mount();
    await act(async () => {
      await expect(fetchBills()).rejects.toMatchObject({ status: 403 });
    });

    fireEvent.click(screen.getByRole("button", { name: "Company list" }));

    expect(location.href).toBe(`${env.ACCOUNTS_API_URL}/entity`);
  });

  it("names a module that is simply off without talking of a trial", async () => {
    fetchMock.mockResolvedValue(refuse("module_off"));
    mount();
    await act(async () => {
      await expect(fetchBills()).rejects.toMatchObject({ status: 403 });
    });
    expect(screen.getByText("Payment Request is switched off")).toBeInTheDocument();
  });

  it("drops the error toasts once it is up - one dialog, not one toast per action", async () => {
    fetchMock.mockImplementation(async () => refuse("trial_ended"));
    mount();
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        await fetchBills().catch((err: Error) => held.show(err.message, "error"));
      });
    }
    expect(screen.queryByText("Your Payment Request free trial has ended.")).toBeNull();
    act(() => {
      held.show("Saved", "success");
    });
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("any other 403 opens nothing", async () => {
    fetchMock.mockResolvedValue(answer(403, { detail: "Not yours" }));
    mount();
    await act(async () => {
      await expect(fetchBills()).rejects.toMatchObject({ status: 403 });
    });
    expect(moduleOffReason()).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("opens over the module page when the entitlements say the trial ended", async () => {
    setAuth(unsignedToken({ billing_enabled: true, role: "admin" }), ENTITY, "MY");
    fetchMock.mockResolvedValue(
      answer(200, {
        billing_enabled: false,
        petty_cash_enabled: true,
        billing_off_reason: "trial_ended",
      }),
    );
    mount(
      <ModuleGate>
        <p>The payment requests</p>
      </ModuleGate>,
    );

    await waitFor(() => expect(screen.getByText("Your free trial has ended")).toBeInTheDocument());
    expect(screen.queryByText("The payment requests")).toBeNull();
  });
});
