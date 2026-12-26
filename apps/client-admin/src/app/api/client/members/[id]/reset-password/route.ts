import { NextResponse, type NextRequest } from "next/server";
import { SETUP_PERMISSIONS, holds } from "@onepunch/client-core/permissions";
import {
  ApiError,
  callAuth,
  callTenant,
} from "@onepunch/client-core/server/api-client";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import { withClient } from "@onepunch/client-core/server/with-client";
import type { Member } from "@/lib/types";

/** Emails a member of the current client a link to choose a new password. The link only ever goes to their own address. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withClient(request, async ({ token, client }) => {
    if (!holds(client, SETUP_PERMISSIONS.usersManage))
      throw new ApiError(403, "You don't have permission to do that.");
    const members = await callTenant<Member[]>(
      `clients/${client.clientEntityId}/members`,
      { token },
    );
    const email = members.find((member) => member.membershipId === id)?.email;
    if (!email) throw new ApiError(404, "That person could not be found.");
    await callAuth("auth/forgot-password", {
      method: "POST",
      json: { email },
      clientIp: clientIp(request.headers),
    });
    return NextResponse.json({ ok: true });
  });
}
