import "server-only";
import { CLIENT_HEADER } from "../codes";
import { shellEnv } from "./env";
import { signedHeaders } from "./sign-request";

/** An API call that failed: the HTTP status and a message safe to show. */
export class ApiError extends Error {
  readonly status: number;
  /** A stable reason, for the few refusals a page reacts to. */
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

interface Envelope {
  message?: string;
  status?: number;
  data?: unknown;
}

const isEnvelope = (value: unknown): value is Envelope =>
  typeof value === "object" &&
  value !== null &&
  "status" in value &&
  "message" in value;

export interface CallOptions {
  method?: string;
  token?: string;
  json?: unknown;
  /** The client the request is for. */
  clientId?: string;
  /** The person's own address, so the API's limits count people and not this server. */
  clientIp?: string | null;
  /** Signs the call as this server. */
  signingKey?: string;
}

const REFUSED: Record<number, string> = {
  401: "Your session has ended. Please sign in again.",
  403: "You don't have permission to do that.",
  404: "That could not be found.",
  429: "Too many attempts. Wait a minute and try again.",
};

/** The reason in an ASP.NET problem: its detail, or the first field that was refused. */
function problemText(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const { detail, errors } = data as { detail?: unknown; errors?: unknown };
  if (typeof detail === "string" && detail) return detail;
  if (typeof errors !== "object" || errors === null) return undefined;
  const first: unknown = Object.values(errors).flat()[0];
  return typeof first === "string" && first ? first : undefined;
}

function messageOf(status: number, body: unknown): string {
  if (typeof body === "string" && body.trim() && body.length < 300) return body;
  if (isEnvelope(body)) {
    // AuthApi and Tenant Service always say "Error" here; the reason is in the data.
    const reason = problemText(body.data);
    if (reason) return reason;
    if (typeof body.data === "string" && body.data) return body.data;
    const generic =
      body.message === "Error" || status === 403 || status === 429;
    if (body.message && !generic) return body.message;
  } else {
    const reason = problemText(body);
    if (reason) return reason;
  }
  return REFUSED[status] ?? "The request failed.";
}

/** One call to `{base}/api/v1/{path}` with the reply's envelope removed and failures turned into ApiError. */
export async function callApi<T = unknown>(
  base: string,
  path: string,
  options: CallOptions = {},
): Promise<T> {
  const url = `${base.replace(/\/+$/, "")}/api/v1/${path}`;
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.clientId) headers[CLIENT_HEADER] = options.clientId;
  if (options.clientIp) headers["X-Portal-Client-Ip"] = options.clientIp;
  const body =
    options.json === undefined ? undefined : JSON.stringify(options.json);
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      method,
      headers: signedHeaders(options.signingKey, method, url, headers, body),
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    text = await response.text();
  } catch {
    throw new ApiError(502, "Can't reach the service. Try again in a moment.");
  }

  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : undefined;
  } catch {
    parsed = undefined;
  }

  if (!response.ok) {
    if (response.status >= 500) {
      // The query may hold an invitation token, so only the path is logged.
      console.error(
        `API ${response.status} for ${method} ${url.split("?")[0]}`,
        text.slice(0, 2000),
      );
      throw new ApiError(
        response.status,
        "The service had a problem. Try again in a moment.",
      );
    }
    throw new ApiError(response.status, messageOf(response.status, parsed));
  }
  return (isEnvelope(parsed) ? parsed.data : parsed) as T;
}

/** AuthApi's client-shell endpoints: only a server holding the shell key may call them. */
export const callAuth = <T = unknown>(
  path: string,
  options: CallOptions = {},
) =>
  callApi<T>(shellEnv().authApiUrl, `client-shell/${path}`, {
    ...options,
    signingKey: shellEnv().shellKey,
  });

/** Tenant Service's client-shell endpoints, which act for whoever the token belongs to. */
export const callTenant = <T = unknown>(
  path: string,
  options: CallOptions & { token: string },
) => callApi<T>(shellEnv().tenantApiUrl, `client-shell/${path}`, options);
