import { afterEach, describe, expect, it, vi } from "vitest";
import type { ClientContext } from "@onepunch/client-core/server/with-client";
import { callHandoff } from "./hris";

const env = vi.hoisted(() => ({ portalApiUrl: "", portalKey: undefined }));
vi.mock("@onepunch/client-core/server/env", () => ({ shellEnv: () => env }));

const context = (apps: string[]) =>
  ({
    token: "token",
    session: {},
    client: { clientEntityId: "client-1", apps },
  }) as unknown as ClientContext;

// No APP_CLOSED code: the page reacts to it by reloading, and would ask again, for ever.
describe("callHandoff without a Client Portal", () => {
  afterEach(() => {
    env.portalApiUrl = "";
  });

  it("refuses plainly when this server has no portal API", async () => {
    await expect(
      callHandoff(context(["clientportal"]), "portal/hris-handoff/status"),
    ).rejects.toMatchObject({ status: 404, code: undefined });
  });

  it("refuses plainly when the client doesn't have the portal", async () => {
    env.portalApiUrl = "http://portal.test";
    await expect(
      callHandoff(context(["patrol"]), "portal/hris-handoff/status"),
    ).rejects.toMatchObject({ status: 404, code: undefined });
  });
});
