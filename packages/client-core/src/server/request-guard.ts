import "server-only";
import { appOfUrl } from "../apps/apps";
import { REQUESTED_WITH_HEADER, REQUESTED_WITH_VALUE } from "../codes";
import { shellEnv } from "./env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const isSafe = (method: string) =>
  SAFE_METHODS.has(method.toUpperCase());

function isOurOrigin(origin: string | null, host: string | null): boolean {
  if (!origin) return true;
  try {
    // The host check covers local set-ups where an app isn't at its configured address.
    return (
      new URL(origin).host === host ||
      appOfUrl(origin, shellEnv().appUrls) !== null
    );
  } catch {
    return false;
  }
}

/**
 * Cross-site request defence on top of SameSite=Strict cookies: a request that changes something must carry our header and, when the
 * browser says where it came from, come from one of our apps. Null when fine, else why it was refused.
 */
export function checkRequest(method: string, headers: Headers): string | null {
  if (isSafe(method)) return null;
  if (headers.get(REQUESTED_WITH_HEADER) !== REQUESTED_WITH_VALUE)
    return "Missing request header.";
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  return isOurOrigin(headers.get("origin"), host)
    ? null
    : "Cross-site request refused.";
}

/** The person's address as our own reverse proxy saw it (the last hop), for the APIs' limits per address. */
export function clientIp(headers: Headers): string | null {
  const hops = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops.at(-1) ?? null;
}
