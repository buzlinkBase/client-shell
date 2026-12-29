import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { APP_CLOSED, CLIENT_CHANGED, CLIENT_HEADER } from "../codes";
import {
  chooseClient,
  forgetAccess,
  noClientError,
  type ClientAccess,
} from "./access";
import { ApiError, callApi } from "./api-client";
import { parseEnv } from "./env";
import { inApp } from "./in-app";
import { shellProxy } from "./proxy";
import {
  CLIENT_COOKIE,
  SESSION_COOKIE,
  openSession,
  sealSession,
  sessionFrom,
  type Session,
} from "./session";
import { switchClient } from "./session-routes";
import { withClient } from "./with-client";

const ENV = {
  SESSION_SECRET: Buffer.alloc(32, 7).toString("base64"),
  AUTH_API_URL: "http://auth.test",
  TENANT_API_URL: "http://tenant.test",
  SHELL_SIGNING_KEY: "shell-key",
  CLIENT_ADMIN_URL: "https://admin.client.test",
  CLIENT_PORTAL_URL: "https://portal.client.test",
};
Object.assign(process.env, ENV);

const access = (
  id: string,
  more: Partial<ClientAccess> = {},
): ClientAccess => ({
  clientEntityId: id,
  clientName: `Client ${id}`,
  tenantId: "t1",
  tenantName: "Agency",
  status: "Active",
  roles: [],
  permissions: [],
  isActive: true,
  apps: ["clientportal"],
  ...more,
});

let accounts = 0;
const session = (more: Partial<Session> = {}): Session => ({
  accessToken: "access-1",
  accessExpiresAt: Date.now() + 600_000,
  refreshToken: `refresh-${++accounts}`,
  refreshExpiresAt: Date.now() + 6_000_000,
  account: { id: `account-${accounts}`, email: "a@b.test", name: "Ana" },
  ...more,
});

let clients: ClientAccess[];
/** Access tokens Tenant Service refuses. */
let refusedTokens: Set<string>;
let refreshStatus: number;
const calls: { url: string; headers: Record<string, string> }[] = [];

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify({ message: "m", status, data }), { status });

beforeEach(() => {
  clients = [access("c1"), access("c2")];
  refusedTokens = new Set();
  refreshStatus = 200;
  calls.length = 0;
  forgetAccess();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    calls.push({ url, headers });
    if (url.endsWith("/auth/refresh")) {
      if (refreshStatus !== 200) return json(refreshStatus, null);
      const in10 = new Date(Date.now() + 600_000).toISOString();
      return json(200, {
        accessToken: "access-2",
        accessTokenExpiresAtUtc: in10,
        refreshToken: "refresh-new",
        refreshTokenExpiresAtUtc: in10,
        accountId: `account-${accounts}`,
        email: "a@b.test",
        fullName: "Ana",
      });
    }
    if (refusedTokens.has(headers.Authorization)) return json(401, null);
    return json(200, { clients });
  });
});

const refreshes = () =>
  calls.filter((call) => call.url.endsWith("/auth/refresh")).length;

async function request(
  current: Session,
  {
    method = "GET",
    client = "c1",
    page,
    body,
    path = "/x",
  }: {
    method?: string;
    client?: string;
    page?: string;
    body?: object;
    path?: string;
  } = {},
) {
  return new NextRequest(`http://internal:3400${path}`, {
    method,
    headers: {
      cookie: `${SESSION_COOKIE}=${await sealSession(current)}; ${CLIENT_COOKIE}=${client}`,
      "x-requested-with": "client-shell",
      ...(page ? { [CLIENT_HEADER]: page } : {}),
    },
    body: body && JSON.stringify(body),
  });
}

const answerClient = async ({ client }: { client: ClientAccess }) =>
  NextResponse.json({ client: client.clientEntityId });

describe("withClient", () => {
  it("works in the client chosen last", async () => {
    const response = await withClient(
      await request(session(), { client: "c2", page: "c2", method: "POST" }),
      answerClient,
    );
    expect(await response.json()).toEqual({ client: "c2" });
  });

  it("refuses a change from a page made for another client", async () => {
    const run = vi.fn(answerClient);
    const response = await withClient(
      await request(session(), { client: "c2", page: "c1", method: "POST" }),
      run,
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: CLIENT_CHANGED });
    expect(run).not.toHaveBeenCalled();
  });

  it("refuses a change that doesn't say which client it is for, but allows a read", async () => {
    expect(
      (
        await withClient(
          await request(session(), { method: "DELETE" }),
          answerClient,
        )
      ).status,
    ).toBe(409);
    expect(
      (await withClient(await request(session()), answerClient)).status,
    ).toBe(200);
  });

  it("doesn't take the cookie's word for a client the person has lost", async () => {
    clients = [
      access("c1", { isActive: false, status: "Inactive" }),
      access("c2"),
    ];
    const response = await withClient(
      await request(session(), { client: "c1" }),
      answerClient,
    );
    expect(await response.json()).toEqual({ client: "c2" });
  });

  it("refuses a request without our header", async () => {
    const plain = new NextRequest("http://internal/x", { method: "POST" });
    expect((await withClient(plain, answerClient)).status).toBe(403);
  });

  it("refuses another site, and accepts our own other app", async () => {
    const from = async (origin: string) => {
      const r = await request(session(), { method: "POST", page: "c1" });
      r.headers.set("origin", origin);
      return (await withClient(r, answerClient)).status;
    };
    expect(await from("https://evil.test")).toBe(403);
    expect(await from("https://portal.client.test")).toBe(200);
  });
});

describe("inApp", () => {
  const context = () => ({ session: session(), client: clients[0] });
  const refuse = () => Promise.reject(new ApiError(401, "Unauthorized."));

  it("refuses an app that isn't open for them, without calling it", async () => {
    const call = vi.fn();
    await expect(inApp("patrol", context(), call)).rejects.toMatchObject({
      code: APP_CLOSED,
    });
    expect(call).not.toHaveBeenCalled();
  });

  it("doesn't sign someone out because one app was closed for them", async () => {
    await expect(
      inApp("clientportal", context(), refuse),
    ).rejects.toMatchObject({ status: 403, code: APP_CLOSED });
  });

  it("passes on that the token itself is no longer good", async () => {
    const { client } = context();
    refusedTokens.add("Bearer access-1");
    await expect(
      inApp("clientportal", { session: session(), client }, refuse),
    ).rejects.toMatchObject({ status: 401 });
  });
});

describe("token renewal", () => {
  it("renews once for requests arriving together, and stores the new tokens", async () => {
    const expiring = session({ accessExpiresAt: Date.now() });
    const responses = await Promise.all(
      [1, 2, 3].map(async () =>
        withClient(await request(expiring), answerClient),
      ),
    );
    expect(refreshes()).toBe(1);
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(
        (await openSession(response.cookies.get(SESSION_COOKIE)?.value))
          ?.accessToken,
      ).toBe("access-2");
    }
  });

  it("renews and tries again when a token that looked valid is refused", async () => {
    refusedTokens.add("Bearer access-1");
    const response = await withClient(await request(session()), answerClient);
    expect(response.status).toBe(200);
    expect(refreshes()).toBe(1);
  });

  it("ends the session when the renewal is refused, but not when AuthApi is down", async () => {
    refreshStatus = 401;
    const over = await withClient(
      await request(session({ accessExpiresAt: 0 })),
      answerClient,
    );
    expect(over.status).toBe(401);
    expect(over.cookies.get(SESSION_COOKIE)?.value).toBe("");

    refreshStatus = 503;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const down = await withClient(
      await request(session({ accessExpiresAt: 0 })),
      answerClient,
    );
    expect(down.status).toBe(503);
    expect(down.cookies.get(SESSION_COOKIE)).toBeUndefined();
  });

  it("signs calls to AuthApi and never those to Tenant Service", async () => {
    await withClient(
      await request(session({ accessExpiresAt: 0 })),
      answerClient,
    );
    expect(
      calls.map((call) => [call.url, "X-Signature" in call.headers]),
    ).toEqual([
      ["http://auth.test/api/v1/client-shell/auth/refresh", true],
      ["http://tenant.test/api/v1/client-shell/me", false],
    ]);
  });
});

describe("callApi", () => {
  const messageFor = async (status: number, body: unknown) => {
    vi.stubGlobal("fetch", async () => Response.json(body, { status }));
    return callApi("http://auth.test", "x").catch((e: ApiError) => e.message);
  };

  it('shows the reason AuthApi and Tenant Service give, not their "Error"', async () => {
    const problem = (status: number, data: unknown) =>
      messageFor(status, { status, message: "Error", data });
    expect(
      await problem(401, {
        title: "Unauthorized",
        detail: "Invalid email or password.",
      }),
    ).toBe("Invalid email or password.");
    expect(
      await problem(400, { errors: { Email: ["Enter a valid email."] } }),
    ).toBe("Enter a valid email.");
    expect(await problem(404, null)).toBe("That could not be found.");
  });

  it("falls back to its own words when a refusal gives no reason", async () => {
    expect(await messageFor(401, { title: "Unauthorized", status: 401 })).toBe(
      "Your session has ended. Please sign in again.",
    );
  });
});

describe("switchClient", () => {
  const to = async (clientId: string) =>
    switchClient(
      await request(session(), {
        method: "POST",
        page: "c1",
        body: { clientId },
        path: "/api/session/client",
      }),
    );

  it("moves to a client of theirs and says which apps it has", async () => {
    const response = await to("c2");
    expect(response.cookies.get(CLIENT_COOKIE)?.value).toBe("c2");
    expect(
      (await response.json()).apps.map((app: { key: string }) => app.key),
    ).toEqual(["admin", "clientportal"]);
  });

  it("refuses a client that isn't theirs or is switched off", async () => {
    clients = [access("c1"), access("c2", { isActive: false })];
    expect((await to("c2")).status).toBe(403);
    expect((await to("elsewhere")).status).toBe(403);
  });
});

describe("shellProxy", () => {
  const options = { appUrl: "https://portal.client.test" };

  it("sends someone signed out to Client Admin, with the public address to come back to", async () => {
    const response = await shellProxy(
      new NextRequest("http://internal:3300/billing?month=1"),
      options,
    );
    expect(response.headers.get("location")).toBe(
      `https://admin.client.test/login?returnUrl=${encodeURIComponent("https://portal.client.test/billing?month=1")}`,
    );
  });

  it("keeps someone signed in, and says so, when the renewal fails for a passing reason", async () => {
    refreshStatus = 503;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const response = await shellProxy(
      await request(session({ accessExpiresAt: 0 }), { path: "/x?token=s3" }),
      options,
    );
    expect(response.status).toBe(503);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get(SESSION_COOKIE)).toBeUndefined();
    expect(await response.text()).toContain("You are still signed in");
    expect(log.mock.calls.join()).toContain("kept: renewal failed");
    expect(log.mock.calls.join()).not.toContain("s3");
  });

  it("opens the page on a token that still works, though renewing it failed", async () => {
    refreshStatus = 503;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const response = await shellProxy(
      await request(session({ accessExpiresAt: Date.now() + 20_000 })),
      options,
    );
    expect(response.status).toBe(200);
  });

  it("logs why a session ended", async () => {
    refreshStatus = 401;
    const log = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    await shellProxy(await request(session({ accessExpiresAt: 0 })), options);
    expect(log.mock.calls.join()).toContain("ended: renewal refused");
    expect(log.mock.calls.join()).not.toContain("refresh-");
  });

  it("renews tokens before a page renders, for both the page and the browser", async () => {
    const response = await shellProxy(
      await request(session({ accessExpiresAt: 0 })),
      options,
    );
    expect(
      (await openSession(response.cookies.get(SESSION_COOKIE)?.value))
        ?.accessToken,
    ).toBe("access-2");
    expect(response.headers.get("x-middleware-override-headers")).toContain(
      "cookie",
    );
  });
});

describe("chooseClient", () => {
  it("prefers a client that has the app they are heading for", () => {
    const list = [access("c1"), access("c2", { apps: ["patrol"] })];
    expect(chooseClient(list, "c1", "patrol")?.clientEntityId).toBe("c2");
    expect(chooseClient(list, "c1")?.clientEntityId).toBe("c1");
    expect(chooseClient(list, "c1", "admin")?.clientEntityId).toBe("c1");
  });

  it("skips a client with nothing to open, and finds none when all are off", () => {
    expect(
      chooseClient([access("c1", { apps: [] }), access("c2")])?.clientEntityId,
    ).toBe("c2");
    const off = [access("c1", { isActive: false, status: "AgencySuspended" })];
    expect(chooseClient(off)).toBeNull();
    expect(noClientError(off).message).toContain("suspended");
  });
});

describe("parseEnv", () => {
  it("refuses a cookie domain the browser would drop", () => {
    expect(() =>
      parseEnv({ ...ENV, SESSION_COOKIE_DOMAIN: "other.test" }),
    ).toThrow("parent domain");
    expect(() =>
      parseEnv({ ...ENV, SESSION_COOKIE_DOMAIN: "lient.test" }),
    ).toThrow("parent domain");
    expect(
      parseEnv({ ...ENV, SESSION_COOKIE_DOMAIN: ".client.test" }).cookieDomain,
    ).toBe("client.test");
  });

  it("refuses a short secret", () => {
    expect(() => parseEnv({ ...ENV, SESSION_SECRET: "c2hvcnQ=" })).toThrow(
      "32 random bytes",
    );
  });
});

it("reads the API's times as UTC, with or without the marker", () => {
  const base = {
    accessToken: "",
    refreshToken: "",
    accountId: "",
    email: "a@b.test",
    fullName: null,
    refreshTokenExpiresAtUtc: "2027-01-01T00:00:00Z",
  };
  const bare = sessionFrom({
    ...base,
    accessTokenExpiresAtUtc: "2027-01-01T00:00:00.1234567",
  });
  expect(bare.accessExpiresAt).toBe(Date.UTC(2027, 0, 1, 0, 0, 0, 123));
  expect(bare.account.name).toBe("a@b.test");
});
