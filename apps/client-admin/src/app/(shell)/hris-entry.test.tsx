import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { request } from "@onepunch/client-core/browser/shell-client";
import { HrisEntry } from "./hris-entry";

vi.mock("@onepunch/client-core/browser/shell-client", () => ({
  request: vi.fn(),
}));

// jsdom has no IntersectionObserver, which the trial card uses to count down only while it can be seen.
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

const entry = (userId: string) => (
  <HrisEntry
    userId={userId}
    hrisUrl="http://hris.test/login"
    trialClosed={false}
    onCloseTrial={() => {}}
  />
);

describe("HrisEntry", () => {
  afterEach(() => localStorage.clear());

  it("offers the trial to someone without an HRIS company", async () => {
    vi.mocked(request).mockResolvedValue({ hasCompany: false });
    render(entry("a"));
    expect(
      await screen.findByRole("button", { name: /Try HRIS/ }),
    ).toBeDefined();
    expect(request).toHaveBeenCalledWith("/api/hris/status");
  });

  it("is a plain link for someone who has one", async () => {
    vi.mocked(request).mockResolvedValue({ hasCompany: true });
    render(entry("b"));
    expect(
      await screen.findByRole("button", { name: /Go to HRIS/ }),
    ).toBeDefined();
    expect(screen.queryByText("Try One Punch HRIS")).toBeNull();
  });
});
