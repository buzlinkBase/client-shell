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
  writeSession,
} from "./session";

/** Client Admin's sign-in page, coming back to `returnUrl` afterwards. */
export function signInUrl(returnUrl?: string): string {
  const url = new URL("/login", shellEnv().appUrls.admin);
  if (returnUrl) url.searchParams.set("returnUrl", returnUrl);
  return url.toString();
}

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
      if (error instanceof ApiError && error.status === 401) {
        session = null;
        ended = true;
      }
    }
  }

  if (!session) {
    if (ended) request.cookies.delete(SESSION_COOKIE);
    const target = new URL(`${pathname}${search}`, appUrl);
    // Client Admin's home is left out, so that someone with only one other app goes straight to it after signing in.
    const isAdminHome =
      pathname === "/" &&
      target.origin === new URL(shellEnv().appUrls.admin).origin;
    const response = isPublic(pathname)
      ? NextResponse.next({ request })
      : NextResponse.redirect(
          signInUrl(isAdminHome ? undefined : target.toString()),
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
