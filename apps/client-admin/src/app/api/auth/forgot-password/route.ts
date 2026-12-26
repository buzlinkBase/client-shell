import { NextResponse, type NextRequest } from "next/server";
import { ApiError, callAuth } from "@onepunch/client-core/server/api-client";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import { guarded, readJson } from "@onepunch/client-core/server/with-client";

export const POST = (request: NextRequest) =>
  guarded(request, async () => {
    const { email } = await readJson<{ email: string }>(request);
    if (!email) throw new ApiError(400, "Enter your email.");
    await callAuth("auth/forgot-password", {
      method: "POST",
      json: { email },
      clientIp: clientIp(request.headers),
    });
    return NextResponse.json({ ok: true });
  });
