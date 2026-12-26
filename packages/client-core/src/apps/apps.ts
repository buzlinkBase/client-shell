import type { AppLink, ClientAppKey } from "../types";

/** Where each app is served. An app without an address isn't deployed here and is never offered. */
export type AppUrls = Partial<Record<ClientAppKey, string | undefined>>;

/** Every client app, in the order the switcher lists them. Adding an app is one more entry, plus its address. */
const APPS: readonly Omit<AppLink, "url">[] = [
  {
    key: "admin",
    name: "Client Admin",
    description: "Users, roles and your profile",
  },
  {
    key: "clientportal",
    name: "Client Portal",
    description: "Time records, bills and service updates",
  },
  {
    key: "patrol",
    name: "OnePatrol",
    description: "Patrol rounds, incidents and reports",
  },
];

/** What an app is called, for grouping its permissions. */
export const appName = (key: string): string =>
  APPS.find((app) => app.key === key)?.name ?? key;

function originOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.origin
      : null;
  } catch {
    return null;
  }
}

/** The apps a person can open: Client Admin always, the others when `available` lists them (Tenant Service decides). */
export function appLinks(
  available: readonly string[],
  urls: AppUrls,
): AppLink[] {
  return APPS.flatMap((app) => {
    const url = urls[app.key]?.trim().replace(/\/+$/, "");
    const open = app.key === "admin" || available.includes(app.key);
    return open && originOf(url) && url ? [{ ...app, url }] : [];
  });
}

/** The app an address belongs to; null when it is not one of ours, so sign-in can't be used to send people elsewhere. */
export function appOfUrl(
  value: string | null | undefined,
  urls: AppUrls,
): ClientAppKey | null {
  const origin = originOf(value ?? undefined);
  if (!origin) return null;
  return APPS.find((app) => originOf(urls[app.key]) === origin)?.key ?? null;
}

/**
 * Where to go after signing in: the page they came from when it is in an app they can open, else their only app, else Client
 * Admin's home, which shows the apps to choose from.
 */
export function landingUrl(
  available: readonly string[],
  urls: AppUrls,
  returnUrl?: string | null,
): string {
  const links = appLinks(available, urls);
  const target = appOfUrl(returnUrl, urls);
  if (returnUrl && target && links.some((app) => app.key === target))
    return returnUrl;
  const others = links.filter((app) => app.key !== "admin");
  return others.length === 1 ? `${others[0].url}/` : "/";
}
