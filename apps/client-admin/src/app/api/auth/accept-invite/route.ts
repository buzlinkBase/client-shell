import { NextResponse, type NextRequest } from "next/server";
import { ApiError, callAuth } from "@onepunch/client-core/server/api-client";
import { clientIp } from "@onepunch/client-core/server/request-guard";
import { CLIENT_COOKIE, remember } from "@onepunch/client-core/server/session";
import {
  errorResponse,
  guarded,
  readJson,
} from "@onepunch/client-core/server/with-client";
import type { InvitePreview } from "@/lib/types";
import { signIn } from "@/server/sign-in";

/**
 * Accepts an invitation. A new account is signed in with the password just chosen; someone who already had one is asked to sign in,
 * because holding the link doesn't prove the account is theirs.
 */
export const POST = (request: NextRequest) =>
  guarded(request, async () => {
    const { token, password } = await readJson<{
      token: string;
      password: string;
    }>(request);
    if (!token)
      throw new ApiError(
        400,
        "This link is incomplete. Open it again from your email.",
      );
    const address = clientIp(request.headers);
    const { email } = await callAuth<InvitePreview>(
      `invitations/preview?token=${encodeURIComponent(token)}`,
      { clientIp: address },
    );
    const { clientEntityId, accountCreated } = await callAuth<{
      clientEntityId: string;
      accountCreated: boolean;
    }>("invitations/accept", {
      method: "POST",
      json: { token, password },
      clientIp: address,
    });

    if (accountCreated && password) {
      try {
        return await signIn(request, {
          email,
          password,
          clientId: clientEntityId,
        });
      } catch (error) {
        // They have joined, and the link is spent: signing in by hand is the way on, not trying the link again.
        errorResponse(error);
      }
    }
    const response = NextResponse.json({ url: "/login?joined=1" });
    // So signing in opens the client they just joined.
    remember(response, CLIENT_COOKIE, clientEntityId);
    return response;
  });
