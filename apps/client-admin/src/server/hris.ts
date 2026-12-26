import "server-only";
import {
  callApi,
  type CallOptions,
} from "@onepunch/client-core/server/api-client";
import { shellEnv } from "@onepunch/client-core/server/env";
import { appClosedError, inApp } from "@onepunch/client-core/server/in-app";
import type { ClientContext } from "@onepunch/client-core/server/with-client";

/** The HRIS app (HRIS_APP_URL) as an origin, or undefined when it is unset or not an http(s) address. */
export function hrisOrigin(): string | undefined {
  try {
    const url = new URL(process.env.HRIS_APP_URL ?? "");
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
}

/** hrms-api's HRIS handoff. It is part of the Client Portal there, so only a client that has the portal can use it. */
export async function callHandoff<T>(
  context: ClientContext,
  path: string,
  options: Pick<CallOptions, "method"> = {},
): Promise<T> {
  const { portalApiUrl, portalKey } = shellEnv();
  if (!portalApiUrl) throw appClosedError("clientportal");
  return inApp("clientportal", context, () =>
    callApi<T>(portalApiUrl, path, {
      ...options,
      token: context.token,
      clientId: context.client.clientEntityId,
      signingKey: portalKey,
    }),
  );
}
