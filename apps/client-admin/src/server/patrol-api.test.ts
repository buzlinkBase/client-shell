import { describe, expect, it } from "vitest";
import { isPatrolPath } from "./patrol-api";

describe("isPatrolPath", () => {
  it("lets the web app's areas through", () => {
    expect(isPatrolPath(["findings"])).toBe(true);
    expect(isPatrolPath(["location-proposals", "pending-count"])).toBe(true);
    expect(isPatrolPath(["inspection-zones", "4f0c", "qr-codes"])).toBe(true);
  });

  it.each([
    [["me", "patrol"]],
    [["dev", "nfc"]],
    [[]],
    [["findings", "..", "me"]],
    [["findings", "a/../../me"]],
    [["findings", "%2e%2e"]],
    [["findings", "a?b"]],
  ])("refuses %j", (segments) => {
    expect(isPatrolPath(segments)).toBe(false);
  });
});
