import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FileRowRemoveButton } from "@/components/payment-request/FileRowRemoveButton";

// The user, 2026-12-11: a file row's × keeps its look - a 32px square, a 20px glyph - in a 44x44
// tap area (frontend rules: tap targets >= 44x44), the same as Petty Cash's receipt row.
describe("FileRowRemoveButton", () => {
  it("is a 44x44 tap area holding the 32px square and the 20px ×", () => {
    render(<FileRowRemoveButton label="Remove slip.pdf" onClick={() => undefined} />);
    const button = screen.getByRole("button", { name: "Remove slip.pdf" });
    expect(button).toHaveClass("h-11", "w-11");
    const square = button.firstElementChild as HTMLElement;
    expect(square).toHaveClass("h-8", "w-8", "group-hover:bg-state-hover");
    const glyph = square.firstElementChild as HTMLElement;
    expect(glyph).toHaveTextContent("close");
    expect(glyph).toHaveClass("material-symbols-outlined", "text-[20px]");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    render(<FileRowRemoveButton label="Delete paid.pdf" onClick={onClick} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete paid.pdf" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
