import { NextResponse, type NextRequest } from "next/server";
import { callAuth } from "@onepunch/client-core/server/api-client";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import { clearSession } from "@onepunch/client-core/server/session";
import {
  errorResponse,
  readJson,
  withSession,
} from "@onepunch/client-core/server/with-client";

/** Every session of the account ends with its password, so this one's cookie goes too. */
export async function POST(request: NextRequest) {
  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await readJson<{ currentPassword: string; newPassword: string }>(
      request,
    );
  } catch (error) {
    return errorResponse(error);
  }
  return withSession(request, async (session) => {
    await callAuth("auth/change-password", {
      method: "POST",
      token: session.accessToken,
      json: {
        currentPassword: body.currentPassword,
        newPassword: body.newPassword,
      },
      clientIp: clientIp(request.headers),
    });
    const response = NextResponse.json({ ok: true });
    clearSession(response);
    return response;
  });
}
