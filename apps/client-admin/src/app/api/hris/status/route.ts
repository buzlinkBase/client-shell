import { NextResponse, type NextRequest } from "next/server";
import { withClient } from "@onepunch/client-core/server/with-client";
import { callHandoff } from "@/server/hris";

/** Whether the signed-in person already uses the HRIS with a company of their own: "Go to HRIS" rather than "Try HRIS". */
export const GET = (request: NextRequest) =>
  withClient(request, async (context) => {
    const { hasCompany } = await callHandoff<{ hasCompany: boolean }>(
      context,
      "portal/hris-handoff/status",
    );
    return NextResponse.json({ hasCompany });
  });
