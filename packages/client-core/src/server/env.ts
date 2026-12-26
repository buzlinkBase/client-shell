import "server-only";
import { z } from "zod";
import type { AppUrls } from "../apps/apps";

const url = (name: string) => z.url(`${name} must be a URL`);
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );

const schema = z.object({
  SESSION_SECRET: z.string().min(1, "SESSION_SECRET is required"),
  SESSION_COOKIE_DOMAIN: optional(z.string()),
  COOKIE_SECURE: optional(z.string()),
  AUTH_API_URL: url("AUTH_API_URL"),
  TENANT_API_URL: url("TENANT_API_URL"),
  SHELL_SIGNING_KEY: z.string().min(1, "SHELL_SIGNING_KEY is required"),
  PORTAL_API_URL: optional(url("PORTAL_API_URL")),
  PORTAL_SIGNING_KEY: optional(z.string()),
  PATROL_API_URL: optional(url("PATROL_API_URL")),
  CLIENT_ADMIN_URL: url("CLIENT_ADMIN_URL"),
  CLIENT_PORTAL_URL: optional(url("CLIENT_PORTAL_URL")),
  ONE_PATROL_URL: optional(url("ONE_PATROL_URL")),
});

export interface ShellEnv {
  /** 32 bytes, from SESSION_SECRET (base64). The same in every client app, so they all read one session. */
  sessionKey: Uint8Array;
  /** The parent domain the client apps share; unset keeps the cookies on this host (local development). */
  cookieDomain?: string;
  secureCookies: boolean;
  authApiUrl: string;
  tenantApiUrl: string;
  /** Signs calls to AuthApi's client-shell endpoints (its PortalAuth:ShellServiceKey). */
  shellKey: string;
  portalApiUrl?: string;
  portalKey?: string;
  patrolApiUrl?: string;
  appUrls: AppUrls & { admin: string };
}

export function parseEnv(source: Record<string, string | undefined>): ShellEnv {
  const parsed = schema.safeParse(source);
  if (!parsed.success)
    throw new Error(
      `Invalid server configuration: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`,
    );
  const env = parsed.data;

  const key = Buffer.from(env.SESSION_SECRET, "base64");
  if (key.length !== 32)
    throw new Error("SESSION_SECRET must be 32 random bytes, base64-encoded.");

  const cookieDomain = env.SESSION_COOKIE_DOMAIN?.replace(
    /^\./,
    "",
  ).toLowerCase();
  const adminHost = new URL(env.CLIENT_ADMIN_URL).hostname;
  // The browser would drop the cookie silently, and every sign-in would seem to do nothing.
  if (
    cookieDomain &&
    adminHost !== cookieDomain &&
    !adminHost.endsWith(`.${cookieDomain}`)
  )
    throw new Error(
      "SESSION_COOKIE_DOMAIN must be a parent domain of CLIENT_ADMIN_URL.",
    );

  return {
    sessionKey: new Uint8Array(key),
    cookieDomain,
    secureCookies: env.COOKIE_SECURE
      ? env.COOKIE_SECURE.toLowerCase() !== "false"
      : source.NODE_ENV === "production",
    authApiUrl: env.AUTH_API_URL,
    tenantApiUrl: env.TENANT_API_URL,
    shellKey: env.SHELL_SIGNING_KEY,
    portalApiUrl: env.PORTAL_API_URL,
    portalKey: env.PORTAL_SIGNING_KEY,
    patrolApiUrl: env.PATROL_API_URL,
    appUrls: {
      admin: env.CLIENT_ADMIN_URL,
      clientportal: env.CLIENT_PORTAL_URL,
      patrol: env.ONE_PATROL_URL,
    },
  };
}

let cached: ShellEnv | null = null;

/** Read on first use, not at import, so a build doesn't need the runtime secrets. */
export function shellEnv(): ShellEnv {
  return (cached ??= parseEnv(process.env));
}
