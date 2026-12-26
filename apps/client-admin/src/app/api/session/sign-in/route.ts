import { NextResponse, type NextRequest } from "next/server";
import { signInUrl } from "@onepunch/client-core/server/proxy";

/**
 * GET ?returnUrl=: on to the sign-in page. OnePatrol's web app has no server that knows Client Admin's address, so it goes through
 * here. The page only returns to one of our own apps, whatever the address says.
 */
export const GET = (request: NextRequest) =>
  NextResponse.redirect(
    signInUrl(request.nextUrl.searchParams.get("returnUrl") ?? undefined),
  );
