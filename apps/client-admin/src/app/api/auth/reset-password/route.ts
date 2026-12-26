import { NextResponse, type NextRequest } from "next/server";
import { callAuth } from "@onepunch/client-core/server/api-client";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import { guarded, readJson } from "@onepunch/client-core/server/with-client";

export const POST = (request: NextRequest) =>
  guarded(request, async () => {
    const { email, token, newPassword } = await readJson<{
      email: string;
      token: string;
      newPassword: string;
    }>(request);
    await callAuth("auth/reset-password", {
      method: "POST",
      json: { email, token, newPassword },
      clientIp: clientIp(request.headers),
    });
    return NextResponse.json({ ok: true });
  });
