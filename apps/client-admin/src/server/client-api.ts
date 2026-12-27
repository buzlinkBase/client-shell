import "server-only";

export interface ApiTarget {
  api: "tenant" | "auth";
  path: string;
}

const ID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

// Everything Client Admin's pages may ask for, written as "METHOD path". Nothing else is passed on.
const TENANT_CALLS = [
  "GET members",
  `PUT members/${ID}/roles`,
  `PUT members/${ID}/properties`,
  `PATCH members/${ID}/status`,
  `DELETE members/${ID}`,
  "GET roles",
  "GET roles/permissions",
  "POST roles",
  `PUT roles/${ID}`,
  `DELETE roles/${ID}`,
  "GET activity",
  "GET properties",
  "POST properties",
  `PUT properties/${ID}`,
  `POST properties/${ID}/(retire|restore)`,
  "GET directory",
  "POST directory/(departments|positions|people)",
  `PUT directory/(departments|positions|people)/${ID}`,
  `POST directory/(departments|positions|people)/${ID}/(retire|restore)`,
].map((call) => new RegExp(`^${call}$`, "i"));

const AUTH_CALLS = [
  "GET invitations",
  "POST invitations",
  `POST invitations/${ID}/(resend|revoke)`,
].map((call) => new RegExp(`^${call}$`, "i"));

/** The API call behind one of our addresses, always for the client being worked in; null when it isn't one we offer. */
export function targetOf(
  method: string,
  path: string,
  clientId: string,
): ApiTarget | null {
  const call = `${method} ${path}`;
  if (TENANT_CALLS.some((allowed) => allowed.test(call)))
    return { api: "tenant", path: `clients/${clientId}/${path}` };
  if (!AUTH_CALLS.some((allowed) => allowed.test(call))) return null;
  return {
    api: "auth",
    path:
      call === "GET invitations"
        ? `invitations?clientEntityId=${clientId}`
        : path,
  };
}
