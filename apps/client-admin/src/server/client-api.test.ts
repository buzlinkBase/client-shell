import { describe, expect, it } from "vitest";
import { targetOf } from "./client-api";

const client = "11111111-1111-1111-1111-111111111111";
const other = "22222222-2222-2222-2222-222222222222";

describe("targetOf", () => {
  it("puts the current client into the address", () => {
    expect(targetOf("GET", "members", client)).toEqual({
      api: "tenant",
      path: `clients/${client}/members`,
    });
    expect(targetOf("GET", "invitations", client)).toEqual({
      api: "auth",
      path: `invitations?clientEntityId=${client}`,
    });
    expect(targetOf("POST", `invitations/${other}/resend`, client)).toEqual({
      api: "auth",
      path: `invitations/${other}/resend`,
    });
  });

  it.each([
    ["GET", "me"],
    ["GET", `members/../../${other}/members`],
    ["DELETE", "members"],
    ["POST", "members"],
    ["GET", "invitations/preview"],
    ["POST", "invitations/accept"],
    ["GET", "members\nx"],
    ["GET", ""],
  ])("doesn't pass on %s %s", (method, path) => {
    expect(targetOf(method, path, client)).toBeNull();
  });
});
