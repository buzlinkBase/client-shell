import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_HEADER } from "@onepunch/client-core/codes";
import { ApiError } from "@onepunch/client-core/server/api-client";
import { shellEnv } from "@onepunch/client-core/server/env";
import { inApp } from "@onepunch/client-core/server/in-app";
import { withClient } from "@onepunch/client-core/server/with-client";

// What OnePatrol's web app uses. The guards' own endpoints (me, dev) are not among them.
const AREAS = new Set([
  "activity-log",
  "approved-devices",
  "attachments",
  "buildings",
  "findings",
  "incident-types",
  "inspection-flags",
  "inspection-zones",
  "inspections",
  "live",
  "location-proposals",
  "officers",
  "patrol-rounds",
  "qr-codes",
  "reports",
  "settings",
  "shifts",
]);

/** The browser's time zone, which OnePatrol starts a new client in. */
const TIME_ZONE_HEADER = "X-Time-Zone";

const MAX_BODY_BYTES = 25 * 1024 * 1024;
const PASSED_BACK = [
  "content-type",
  "content-disposition",
  "cache-control",
  "etag",
];

/** Whether the path is one OnePatrol's web app may use. Refuses anything that could climb out of its area. */
export const isPatrolPath = (segments: readonly string[]) =>
  AREAS.has(segments[0] ?? "") &&
  segments.every((part) => /^[\w.~-]+$/.test(part) && !/^\.+$/.test(part));

/** Passes a request of OnePatrol's web app on to its API, with the person's token and the client they work in. */
export async function forwardToPatrol(
  request: NextRequest,
  segments: string[],
): Promise<NextResponse> {
  const { patrolApiUrl } = shellEnv();
  if (!patrolApiUrl || !isPatrolPath(segments))
    return NextResponse.json(
      { error: "That could not be found." },
      { status: 404 },
    );
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    return NextResponse.json(
      { error: "That file is too large (25 MB at most)." },
      { status: 413 },
    );

  // Read before anything else: the call may have to be made twice.
  const body =
    request.method === "GET" ? undefined : await request.arrayBuffer();
  if (body && body.byteLength > MAX_BODY_BYTES)
    return NextResponse.json(
      { error: "That file is too large (25 MB at most)." },
      { status: 413 },
    );

  return withClient(request, (context) =>
    inApp("patrol", context, async () => {
      const { token, client } = context;
      const headers: Record<string, string> = {
        Accept: request.headers.get("accept") ?? "application/json",
        Authorization: `Bearer ${token}`,
        [CLIENT_HEADER]: client.clientEntityId,
      };
      const type = request.headers.get("content-type");
      if (type && body?.byteLength) headers["Content-Type"] = type;
      const timeZone = request.headers.get(TIME_ZONE_HEADER);
      if (timeZone && /^[\w/+-]{1,64}$/.test(timeZone))
        headers[TIME_ZONE_HEADER] = timeZone;

      let upstream: Response;
      try {
        upstream = await fetch(
          `${patrolApiUrl.replace(/\/+$/, "")}/api/v1/${segments.join("/")}${request.nextUrl.search}`,
          {
            method: request.method,
            headers,
            body: body?.byteLength ? body : undefined,
            cache: "no-store",
            signal: AbortSignal.timeout(60_000),
          },
        );
      } catch {
        throw new ApiError(
          502,
          "Can't reach OnePatrol. Try again in a moment.",
        );
      }
      // Only this one is ours to handle (the token is renewed and the call repeated); the app reads every other answer itself.
      if (upstream.status === 401)
        throw new ApiError(
          401,
          "Your session has ended. Please sign in again.",
        );

      const passed = new Headers({
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      });
      for (const name of PASSED_BACK) {
        const value = upstream.headers.get(name);
        if (value) passed.set(name, value);
      }
      const empty = upstream.status === 204 || upstream.status === 304;
      return new NextResponse(empty ? null : upstream.body, {
        status: upstream.status,
        headers: passed,
      });
    }),
  );
}
