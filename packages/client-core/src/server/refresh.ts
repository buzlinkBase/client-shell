import "server-only";
import { callAuth } from "./api-client";
import { sessionFrom, type AuthSession, type Session } from "./session";

/** Renew this long before the token runs out, so it doesn't expire on its way to an API. */
const EXPIRY_SKEW_MS = 30_000;

/**
 * How long a finished renewal is remembered. A page sends several requests at once with the same cookie: those that arrive after one of
 * them renewed the tokens, but before the browser stored the new cookie, get the renewed session. AuthApi covers the same race between
 * the servers of different apps (PortalAuth:ReuseGraceSeconds), so that must stay on.
 */
const GRACE_MS = 60_000;

interface Renewal {
  session: Promise<Session>;
  at: number;
}

// On globalThis, not in this module: Next loads each route as its own module, and a page calls many routes at once.
const shared = globalThis as typeof globalThis & {
  __shellRenewals?: Map<string, Renewal>;
};
const renewals = (shared.__shellRenewals ??= new Map());

export const needsRefresh = (session: Session) =>
  session.accessExpiresAt - EXPIRY_SKEW_MS <= Date.now();

/** New tokens for the session. Requests holding the same refresh token share one renewal. */
export async function refresh(session: Session): Promise<Session> {
  const now = Date.now();
  for (const [token, renewal] of renewals)
    if (now - renewal.at > GRACE_MS) renewals.delete(token);

  // A renewed session may itself have been renewed since.
  let current = session;
  for (let hops = 0; hops < 10; hops++) {
    const done = renewals.get(current.refreshToken);
    if (!done) break;
    current = await done.session;
  }
  if (current !== session && !needsRefresh(current)) return current;

  const token = current.refreshToken;
  const renewal = callAuth<AuthSession>("auth/refresh", {
    method: "POST",
    json: { refreshToken: token },
  }).then(sessionFrom);
  renewals.set(token, { session: renewal, at: now });
  // A failure isn't remembered: the next request tries again.
  renewal.catch(() => renewals.delete(token));
  return renewal;
}
