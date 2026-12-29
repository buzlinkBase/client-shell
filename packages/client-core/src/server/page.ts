import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { ShellView } from "../types";
import { chooseClient, clientsOf, noClientError, shellView } from "./access";
import { ApiError } from "./api-client";
import { brandingOf } from "./branding";
import { CLIENT_COOKIE, SESSION_COOKIE, openSession } from "./session";
import { failureOf, logSession } from "./session-log";

export type PageShell =
  | { state: "signed-out" }
  /** Signed in, but not to anything they can use now; `message` says why. */
  | { state: "unavailable"; message: string; email: string }
  | { state: "ready"; view: ShellView };

/** The signed-in person, for a page being rendered. The proxy has already renewed tokens that were running out. */
export const pageShell = cache(async (): Promise<PageShell> => {
  const jar = await cookies();
  const session = await openSession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return { state: "signed-out" };
  try {
    const clients = await clientsOf(session);
    const client = chooseClient(clients, jar.get(CLIENT_COOKIE)?.value);
    if (!client) throw noClientError(clients);
    return {
      state: "ready",
      view: shellView(
        session,
        client,
        clients,
        await brandingOf(client.tenantId),
      ),
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      logSession("page: token refused", {
        account: session.account.id,
        ...failureOf(error),
      });
      return { state: "signed-out" };
    }
    return {
      state: "unavailable",
      message: error.message,
      email: session.account.email,
    };
  }
});
