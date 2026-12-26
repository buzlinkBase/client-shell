import { describe, expect, it } from "vitest";
import { appLinks, appOfUrl, landingUrl } from "./apps";

const urls = {
  admin: "https://admin.client.test/",
  clientportal: "https://portal.client.test",
  patrol: "https://patrol.client.test",
};

describe("appLinks", () => {
  it("always offers Client Admin, and the others only when available", () => {
    expect(appLinks([], urls).map((a) => a.key)).toEqual(["admin"]);
    expect(appLinks(["patrol"], urls).map((a) => a.key)).toEqual([
      "admin",
      "patrol",
    ]);
  });

  it("leaves out an app that isn't deployed here", () => {
    expect(
      appLinks(["patrol"], { admin: urls.admin }).map((a) => a.key),
    ).toEqual(["admin"]);
  });
});

describe("appOfUrl", () => {
  it("knows our own apps by exact origin", () => {
    expect(appOfUrl("https://portal.client.test/billing?x=1", urls)).toBe(
      "clientportal",
    );
  });

  it.each([
    "https://evil.test/",
    "https://portal.client.test.evil.test/",
    "https://portal.client.test@evil.test/",
    "http://portal.client.test/",
    "javascript:alert(1)",
    "//evil.test",
    "/users",
    "",
    null,
  ])("refuses %s", (value) => {
    expect(appOfUrl(value, urls)).toBeNull();
  });
});

describe("landingUrl", () => {
  it("returns to the page they came from when they can open its app", () => {
    expect(
      landingUrl(
        ["clientportal", "patrol"],
        urls,
        "https://patrol.client.test/rounds",
      ),
    ).toBe("https://patrol.client.test/rounds");
  });

  it("ignores a return address in an app they can't open", () => {
    expect(
      landingUrl(["clientportal"], urls, "https://patrol.client.test/rounds"),
    ).toBe("https://portal.client.test/");
  });

  it("opens the only app, and the home page when there is none or a choice", () => {
    expect(landingUrl(["patrol"], urls)).toBe("https://patrol.client.test/");
    expect(landingUrl([], urls)).toBe("/");
    expect(landingUrl(["clientportal", "patrol"], urls)).toBe("/");
  });
});
