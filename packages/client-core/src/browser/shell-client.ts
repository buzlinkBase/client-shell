import {
  APP_CLOSED,
  CLIENT_CHANGED,
  CLIENT_HEADER,
  COMPANY_SUSPENDED,
  NO_CLIENT,
  REQUESTED_WITH_HEADER,
  REQUESTED_WITH_VALUE,
} from "../codes";
import type { AppLink, ShellView } from "../types";

// Calls from a page to its own server, which holds the tokens. The page's frame carries, as attributes, the client it was rendered for
// and where to sign in again; reading them at the moment of the call means a request always speaks for the page it came from.
export const CLIENT_ATTRIBUTE = "data-shell-client";
export const SIGN_IN_ATTRIBUTE = "data-shell-sign-in";

const frameAttribute = (name: string) =>
  typeof document === "undefined"
    ? null
    : (document.querySelector(`[${name}]`)?.getAttribute(name) ?? null);

export class HttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

/** The browser's own navigation, replaceable in tests. */
export const navigation = {
  go: (url: string) => window.location.assign(url),
  reload: () => window.location.reload(),
};

export interface RequestOptions {
  method?: string;
  json?: unknown;
  form?: FormData;
  signal?: AbortSignal;
}

/** Headers every call must carry. For a caller that can't use `request` (an axios instance). */
export function shellHeaders(): Record<string, string> {
  const client = frameAttribute(CLIENT_ATTRIBUTE);
  return {
    [REQUESTED_WITH_HEADER]: REQUESTED_WITH_VALUE,
    ...(client ? { [CLIENT_HEADER]: client } : {}),
  };
}

// What the page shows is no longer theirs to see. Loading it again takes them where they can go now, or says why they can't.
const STALE_PAGE = new Set([
  CLIENT_CHANGED,
  APP_CLOSED,
  COMPANY_SUSPENDED,
  NO_CLIENT,
]);

/** Reacts to a refusal that ends the page: signed out, switched to another client in another tab, or access gone. True when the page is leaving. */
export function leavePageOn(status: number, code?: string): boolean {
  if (code && STALE_PAGE.has(code) && frameAttribute(CLIENT_ATTRIBUTE)) {
    navigation.reload();
    return true;
  }
  const signIn = frameAttribute(SIGN_IN_ATTRIBUTE);
  if (status !== 401 || !signIn) return false;
  const url = new URL(signIn, window.location.href);
  url.searchParams.set("returnUrl", window.location.href);
  navigation.go(url.toString());
  return true;
}

export async function request<T>(
  url: string,
  { method, json, form, signal }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  let text: string;
  try {
    response = await fetch(url, {
      method: method ?? (json !== undefined || form ? "POST" : "GET"),
      headers: {
        ...shellHeaders(),
        Accept: "application/json",
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new HttpError(0, "Can't reach the server. Check your connection.");
  }

  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  if (!response.ok) {
    const failure = body as { error?: string; code?: string } | undefined;
    leavePageOn(response.status, failure?.code);
    throw new HttpError(
      response.status,
      failure?.error ?? "The request failed.",
      failure?.code,
    );
  }
  return body as T;
}

export const getSession = () => request<ShellView>("/api/session");
/** Works in another client from now on; answers with the apps open to them there. */
export const switchClient = (clientId: string) =>
  request<{ apps: AppLink[] }>("/api/session/client", { json: { clientId } });
export const signOut = () =>
  request<{ ok: true }>("/api/session/sign-out", { method: "POST" });

/** Wording for any failure. */
export const errorText = (error: unknown, fallback = "The request failed.") =>
  error instanceof Error && error.message ? error.message : fallback;
