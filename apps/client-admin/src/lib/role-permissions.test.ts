import { describe, expect, it } from "vitest";
import { groupPermissions, idsToSave, wordsOf } from "./role-permissions";
import type { Permission } from "./types";

const permission = (
  id: string,
  feature: string,
  action: string,
  product = "clientportal",
): Permission => ({
  id,
  module: "Client Users",
  feature,
  action,
  product,
  code: `${product}:${feature}:${action}`,
});

const invite = permission("1", "Users", "Invite");
const timeLogs = permission("2", "Time Logs", "View");
const finding = permission("3", "Finding", "View", "patrol");

describe("groupPermissions", () => {
  it("groups by app, with users and roles under Client Admin", () => {
    expect(
      groupPermissions([finding, timeLogs, invite]).map((g) => [
        g.app,
        g.features.map((f) => f.name),
      ]),
    ).toEqual([
      ["Client Admin", ["Users"]],
      ["Client Portal", ["Time Logs"]],
      ["OnePatrol", ["Finding"]],
    ]);
  });
});

describe("idsToSave", () => {
  it("keeps what the role holds but the editor doesn't show", () => {
    expect(idsToSave(["1"], [timeLogs, finding], [invite, timeLogs])).toEqual([
      "1",
      "3",
    ]);
  });
});

it("words an action", () => {
  expect(wordsOf("SignOff")).toBe("Sign off");
  expect(wordsOf("View")).toBe("View");
});
