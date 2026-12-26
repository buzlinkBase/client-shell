import { NextResponse, type NextRequest } from "next/server";
import { callApi } from "@onepunch/client-core/server/api-client";
import { shellEnv } from "@onepunch/client-core/server/env";
import { appClosedError, inApp } from "@onepunch/client-core/server/in-app";
import { withClient } from "@onepunch/client-core/server/with-client";

/** The Client Portal's own activity log (sign-offs, documents opened, exports). HRIS keeps it and lets only Client Admins read it. */
export const GET = (request: NextRequest) =>
  withClient(request, async (context) => {
    const { portalApiUrl, portalKey } = shellEnv();
    if (!portalApiUrl) throw appClosedError("clientportal");
    return NextResponse.json(
      await inApp("clientportal", context, () =>
        callApi(portalApiUrl, `portal/audit${request.nextUrl.search}`, {
          token: context.token,
          clientId: context.client.clientEntityId,
          signingKey: portalKey,
        }),
      ),
    );
  });
