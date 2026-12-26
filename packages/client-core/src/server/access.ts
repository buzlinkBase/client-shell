import "server-only";
import { appLinks } from "../apps/apps";
import { COMPANY_SUSPENDED, NO_CLIENT } from "../codes";
import type { BrandingView, ShellView } from "../types";
import { ApiError, callTenant } from "./api-client";
import { shellEnv } from "./env";
import type { Session } from "./session";

/** One client the person belongs to, as Tenant Service answers it. Nothing is granted unless `isActive`. */
export interface ClientAccess {
  clientEntityId: string;
  clientName: string;
  tenantId: string;
  tenantName: string | null;
  status: string;
  roles: string[];
  permissions: string[];
  isActive: boolean;
  apps: string[];
}

/** Short, so taking someone's access away shows quickly; long enough that one page load asks once. The APIs check every request anyway. */
const REMEMBER_MS = 20_000;

const shared = globalThis as typeof globalThis & {
  __shellAccess?: Map<string, { at: number; clients: Promise<ClientAccess[]> }>;
};
const known = (shared.__shellAccess ??= new Map());

/** Every client of the person. `fresh` skips what is remembered. */
export function clientsOf(
  session: Session,
  { fresh = false } = {},
): Promise<ClientAccess[]> {
  const now = Date.now();
  for (const [id, entry] of known)
    if (now - entry.at > REMEMBER_MS) known.delete(id);

  const id = session.account.id;
  const hit = known.get(id);
  if (hit && !fresh) return hit.clients;

  const clients = callTenant<{ clients: ClientAccess[] }>("me", {
    token: session.accessToken,
  }).then((me) => me.clients);
  const entry = { at: now, clients };
  known.set(id, entry);
  clients.catch(() => known.get(id) === entry && known.delete(id));
  return clients;
}

/** Forgets what is remembered of one person, or of everyone when a change may affect others. */
export function forgetAccess(accountId?: string) {
  if (accountId) known.delete(accountId);
  else known.clear();
}

/**
 * The client to work in: the one chosen last when it is still open to them, else the first that has the app they are heading for, else
 * the first with any app. Null when no client is open to them.
 */
export function chooseClient(
  clients: readonly ClientAccess[],
  preferred?: string | null,
  app?: string | null,
): ClientAccess | null {
  const open = clients.filter((c) => c.isActive);
  const chosen = open.find((c) => c.clientEntityId === preferred);
  if (chosen && (!app || app === "admin" || chosen.apps.includes(app)))
    return chosen;
  const withApp = app ? open.find((c) => c.apps.includes(app)) : undefined;
  return (
    withApp ?? chosen ?? open.find((c) => c.apps.length > 0) ?? open[0] ?? null
  );
}

/** Why someone who signed in correctly can't work in any client. */
export function noClientError(clients: readonly ClientAccess[]): ApiError {
  return clients.some((c) => c.status === "AgencySuspended")
    ? new ApiError(
        403,
        "This company's account is currently suspended. Please contact the company.",
        COMPANY_SUSPENDED,
      )
    : new ApiError(
        403,
        "Your access has been turned off. Please contact the person who invited you.",
        NO_CLIENT,
      );
}

/** What the browser may know about the session. */
export function shellView(
  session: Session,
  client: ClientAccess,
  clients: readonly ClientAccess[],
  branding: BrandingView | null,
): ShellView {
  const choice = (c: ClientAccess) => ({
    id: c.clientEntityId,
    name: c.clientName,
    companyName: c.tenantName,
  });
  return {
    account: session.account,
    client: {
      ...choice(client),
      companyId: client.tenantId,
      roles: client.roles,
      permissions: client.permissions,
    },
    clients: clients.filter((c) => c.isActive).map(choice),
    apps: appLinks(client.apps, shellEnv().appUrls),
    branding,
  };
}
