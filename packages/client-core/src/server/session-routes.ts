import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { appLinks } from "../apps/apps";
import { clientsOf, forgetAccess, shellView } from "./access";
import { ApiError, callAuth } from "./api-client";
import { COMPANY_COOKIE, brandingOf } from "./branding";
import { shellEnv } from "./env";
import {
  CLIENT_COOKIE,
  SESSION_COOKIE,
  clearSession,
  openSession,
  remember,
} from "./session";
import { logSession } from "./session-log";
import { guarded, readJson, withClient, withSession } from "./with-client";

// The session endpoints every client app has. An app with its own server mounts these; OnePatrol forwards to Client Admin's.

/** GET: who is signed in, the client they work in, and what they can switch to. */
export const getSession = (request: NextRequest) =>
  withClient(request, async ({ session, client, clients }) =>
    NextResponse.json(
      shellView(session, client, clients, await brandingOf(client.tenantId)),
    ),
  );

/** POST {clientId}: work in another client. */
export async function switchClient(
  request: NextRequest,
): Promise<NextResponse> {
  const { clientId } = await readJson<{ clientId: string }>(request).catch(
    () => ({ clientId: undefined }),
  );
  return withSession(request, async (session) => {
    // Asked afresh: the list the person chose from may be a while old.
    const clients = await clientsOf(session, { fresh: true });
    const client = clients.find(
      (c) => c.clientEntityId === clientId && c.isActive,
    );
    if (!client)
      throw new ApiError(403, "You don't have access to that client.");
    const response = NextResponse.json({
      apps: appLinks(client.apps, shellEnv().appUrls),
    });
    remember(response, CLIENT_COOKIE, client.clientEntityId);
    remember(response, COMPANY_COOKIE, client.tenantId);
    return response;
  });
}

/** POST: ends the session in every client app of this browser. */
export const signOut = (request: NextRequest) =>
  guarded(request, async () => {
    const session = await openSession(
      request.cookies.get(SESSION_COOKIE)?.value,
    );
    if (session) {
      logSession("ended: signed out", { account: session.account.id });
      forgetAccess(session.account.id);
      // Best effort: the cookie goes either way, this only ends the tokens early.
      await callAuth("auth/logout", {
        method: "POST",
        json: { refreshToken: session.refreshToken },
      }).catch(() => undefined);
    }
    const response = NextResponse.json({ ok: true });
    clearSession(response);
    return response;
  });
