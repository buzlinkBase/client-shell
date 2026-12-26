import { NextResponse, type NextRequest } from "next/server";
import { withClient } from "@onepunch/client-core/server/with-client";
import { callHandoff, hrisOrigin } from "@/server/hris";

/**
 * Asks for a one-time code for the signed-in person and answers with the HRIS address that redeems it, so the HRIS opens already signed
 * in. The code works once and for about a minute; this app's own tokens never leave the server.
 */
export const POST = (request: NextRequest) =>
  withClient(request, async (context) => {
    const origin = hrisOrigin();
    if (!origin)
      return NextResponse.json(
        { error: "One Punch HRIS isn't set up here." },
        { status: 404 },
      );
    const { code } = await callHandoff<{ code: string }>(
      context,
      "portal/hris-handoff",
      { method: "POST" },
    );
    return NextResponse.json({
      url: `${origin}/portal-handoff?code=${encodeURIComponent(code)}`,
    });
  });
