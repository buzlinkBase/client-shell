import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { appOfUrl, landingUrl } from "@onepunch/client-core/apps/apps";
import {
  chooseClient,
  clientsOf,
  noClientError,
} from "@onepunch/client-core/server/access";
import { callAuth } from "@onepunch/client-core/server/api-client";
import { COMPANY_COOKIE } from "@onepunch/client-core/server/branding";
import { shellEnv } from "@onepunch/client-core/server/env";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import {
  CLIENT_COOKIE,
  remember,
  sessionFrom,
  writeSession,
  type AuthSession,
} from "@onepunch/client-core/server/session";

interface SignIn {
  email: string;
  password: string;
  returnUrl?: string | null;
  /** The client to open, when the sign-in is for one (accepting an invitation). */
  clientId?: string;
}

/** Signs a person in and answers `{ url }`, where they go next. Refused when they have no client to work in. */
export async function signIn(
  request: NextRequest,
  { email, password, returnUrl, clientId }: SignIn,
): Promise<NextResponse> {
  const session = sessionFrom(
    await callAuth<AuthSession>("auth/login", {
      method: "POST",
      json: { email, password },
      clientIp: clientIp(request.headers),
    }),
  );
  const urls = shellEnv().appUrls;
  const clients = await clientsOf(session, { fresh: true });
  const client = chooseClient(
    clients,
    clientId ?? request.cookies.get(CLIENT_COOKIE)?.value,
    appOfUrl(returnUrl, urls),
  );
  if (!client) {
    await callAuth("auth/logout", {
      method: "POST",
      json: { refreshToken: session.refreshToken },
    }).catch(() => undefined);
    throw noClientError(clients);
  }

  const response = NextResponse.json({
    url: landingUrl(client.apps, urls, returnUrl),
  });
  await writeSession(response, session);
  remember(response, CLIENT_COOKIE, client.clientEntityId);
  remember(response, COMPANY_COOKIE, client.tenantId);
  return response;
}
