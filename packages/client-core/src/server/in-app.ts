import "server-only";
import { appName } from "../apps/apps";
import { APP_CLOSED } from "../codes";
import type { ClientAppKey } from "../types";
import { clientsOf, type ClientAccess } from "./access";
import { ApiError } from "./api-client";
import type { Session } from "./session";

export const appClosedError = (app: ClientAppKey) =>
  new ApiError(
    403,
    `${appName(app)} isn't available for this client right now.`,
    APP_CLOSED,
  );

/**
 * Calls an app's own API for someone working in a client. Those APIs answer 401 both to a token that ran out and to a person the app was
 * just closed for. Only the first may end the session, or losing one app would sign them out of all of them.
 */
export async function inApp<T>(
  app: ClientAppKey,
  { session, client }: { session: Session; client: ClientAccess },
  call: () => Promise<T>,
): Promise<T> {
  if (!client.apps.includes(app)) throw appClosedError(app);
  try {
    return await call();
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error;
    // Tenant Service refuses a bad token too, and then this throws its 401.
    await clientsOf(session, { fresh: true });
    throw appClosedError(app);
  }
}
