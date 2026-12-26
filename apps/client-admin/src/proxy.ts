import type { NextRequest } from "next/server";
import { shellEnv } from "@onepunch/client-core/server/env";
import { shellProxy } from "@onepunch/client-core/server/proxy";

const PUBLIC_PATHS = new Set([
  "/login",
  "/accept-invite",
  "/forgot-password",
  "/reset-password",
]);

export const proxy = (request: NextRequest) =>
  shellProxy(request, {
    appUrl: shellEnv().appUrls.admin,
    isPublic: (path) => PUBLIC_PATHS.has(path),
  });

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|icon.svg).*)"],
};
