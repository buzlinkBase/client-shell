import "server-only";
import { EncryptJWT, jwtDecrypt } from "jose";
import type { Account } from "../types";
import { shellEnv } from "./env";

export const SESSION_COOKIE = "cs_session";

/**
 * The client being worked in. Kept apart from the session on purpose: tokens are renewed in the background by several apps at once,
 * and a renewal finishing just after a switch would otherwise put the old client back. It is only a choice, never proof of access:
 * every use is checked against the clients Tenant Service lists. It outlives the session, so the next sign-in opens the same client.
 */
export const CLIENT_COOKIE = "cs_client";

/** What is kept for a signed-in client user, in an encrypted cookie the browser's scripts can't read. */
export interface Session {
  accessToken: string;
  /** Epoch ms. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Epoch ms. */
  refreshExpiresAt: number;
  account: Account;
}

/** What AuthApi answers to a sign-in or a refresh. */
export interface AuthSession {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
  accountId: string;
  email: string;
  fullName: string | null;
}

/** The API's times are UTC, but may come without the marker that says so. */
const utc = (value: string) =>
  Date.parse(/(z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value}Z`);

export const sessionFrom = (result: AuthSession): Session => ({
  accessToken: result.accessToken,
  accessExpiresAt: utc(result.accessTokenExpiresAtUtc),
  refreshToken: result.refreshToken,
  refreshExpiresAt: utc(result.refreshTokenExpiresAtUtc),
  account: {
    id: result.accountId,
    email: result.email,
    name: result.fullName || result.email,
  },
});

const secondsLeft = (session: Session) =>
  Math.max(1, Math.floor((session.refreshExpiresAt - Date.now()) / 1000));

export function sealSession(session: Session): Promise<string> {
  return new EncryptJWT({ session })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${secondsLeft(session)}s`)
    .encrypt(shellEnv().sessionKey);
}

export async function openSession(
  sealed: string | undefined,
): Promise<Session | null> {
  if (!sealed) return null;
  try {
    const { payload } = await jwtDecrypt(sealed, shellEnv().sessionKey, {
      contentEncryptionAlgorithms: ["A256GCM"],
      keyManagementAlgorithms: ["dir"],
    });
    const session = payload.session as Session | undefined;
    return session && session.refreshExpiresAt > Date.now() ? session : null;
  } catch {
    // Changed, expired, or sealed under an older secret: not signed in.
    return null;
  }
}

/** Why a request has no usable session, for the log. Cookies of one name but different domains can all arrive; only one is read. */
export async function whyNoSession(
  sealed: string | undefined,
  cookieHeader: string | null,
): Promise<{ cause: string; sessionCookies: number }> {
  const sessionCookies = (cookieHeader ?? "")
    .split(";")
    .filter((part) => part.trim().startsWith(`${SESSION_COOKIE}=`)).length;
  if (!sealed) return { cause: "no cookie", sessionCookies };
  try {
    await jwtDecrypt(sealed, shellEnv().sessionKey);
    return { cause: "refresh token expired", sessionCookies };
  } catch (error) {
    // jose's code says which: ERR_JWT_EXPIRED, or ERR_JWE_DECRYPTION_FAILED for another SESSION_SECRET.
    const code = (error as { code?: string }).code ?? "unreadable";
    return { cause: code, sessionCookies };
  }
}

function cookieOptions(maxAge: number) {
  const { secureCookies, cookieDomain } = shellEnv();
  return {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "strict" as const,
    path: "/",
    maxAge,
    domain: cookieDomain,
  };
}

export interface CookieWriter {
  cookies: {
    set(
      name: string,
      value: string,
      options: ReturnType<typeof cookieOptions>,
    ): unknown;
  };
}

export async function writeSession(response: CookieWriter, session: Session) {
  response.cookies.set(
    SESSION_COOKIE,
    await sealSession(session),
    cookieOptions(secondsLeft(session)),
  );
}

export function clearSession(response: CookieWriter) {
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
}

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Remembers something for next time that is no secret (the client or company last worked in). */
export function remember(response: CookieWriter, name: string, value: string) {
  response.cookies.set(name, value, cookieOptions(ONE_YEAR));
}
