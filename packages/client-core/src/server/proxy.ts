import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ApiError } from "./api-client";
import { shellEnv } from "./env";
import { needsRefresh, refresh } from "./refresh";
import {
  SESSION_COOKIE,
  clearSession,
  openSession,
  sealSession,
  whyNoSession,
  writeSession,
} from "./session";
import { failureOf, logSession } from "./session-log";

/** Client Admin's sign-in page, coming back to `returnUrl` afterwards. */
export function signInUrl(returnUrl?: string): string {
  const url = new URL("/login", shellEnv().appUrls.admin);
  if (returnUrl) url.searchParams.set("returnUrl", returnUrl);
  return url.toString();
}

/** Shown in place of a page when the session couldn't be renewed for a passing reason. The link loads the same address again. */
const UNREACHABLE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Can't reach the service</title>
<style>:root{color-scheme:light dark}body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:1rem;text-align:center}</style></head>
<body><main><h1>Can't reach the service</h1><p>You are still signed in. Try again in a moment.</p><p><a href="">Try again</a></p></main></body>
</html>`;

const unreachable = () =>
  new NextResponse(UNREACHABLE, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": "10",
    },
  });

/**
 * Runs before a page is rendered (a page can't store cookies itself): renews tokens that are running out, and sends someone who isn't
 * signed in to Client Admin. It only decides what to render; the APIs decide what is allowed.
 *
 * `appUrl` is this app's public address: behind a reverse proxy the request only shows the internal one.
 */
export async function shellProxy(
  request: NextRequest,
  {
    appUrl,
    isPublic = () => false,
  }: { appUrl: string; isPublic?: (path: string) => boolean },
): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  let session = await openSession(request.cookies.get(SESSION_COOKIE)?.value);
  let ended = false;
  let renewed = false;

  if (session && needsRefresh(session)) {
    try {
      session = await refresh(session);
      renewed = true;
    } catch (error) {
      // Refused: the session is over. Anything else (AuthApi is down) may pass, so they stay signed in.
      const refused = error instanceof ApiError && error.status === 401;
      logSession(refused ? "ended: renewal refused" : "kept: renewal failed", {
        at: pathname,
        account: session?.account.id,
        ...failureOf(error),
      });
      if (refused) {
        session = null;
        ended = true;
      } else if (
        session &&
        session.accessExpiresAt <= Date.now() &&
        !isPublic(pathname)
      ) {
        // The page would be built with a token the APIs refuse, and they'd be sent to sign in while still signed in.
        return unreachable();
      }
    }
  }

  if (!session) {
    if (!ended && !isPublic(pathname))
      logSession("sent to sign in", {
        at: pathname,
        // "cross-site" (a link in an email, say) leaves a SameSite=Strict cookie behind.
        from: request.headers.get("sec-fetch-site"),
        ...(await whyNoSession(
          request.cookies.get(SESSION_COOKIE)?.value,
          request.headers.get("cookie"),
        )),
      });
    if (ended) request.cookies.delete(SESSION_COOKIE);
    const response = isPublic(pathname)
      ? NextResponse.next({ request })
      : NextResponse.redirect(
          signInUrl(
            pathname === "/"
              ? undefined
              : new URL(`${pathname}${search}`, appUrl).toString(),
          ),
        );
    if (ended) clearSession(response);
    return response;
  }

  if (!renewed) return NextResponse.next();
  // The page being rendered reads the request's cookie, the browser keeps the response's.
  request.cookies.set(SESSION_COOKIE, await sealSession(session));
  const response = NextResponse.next({ request });
  await writeSession(response, session);
  return response;
}
