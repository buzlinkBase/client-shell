import { NextResponse, type NextRequest } from "next/server";
import { forgetAccess } from "@onepunch/client-core/server/access";
import {
  ApiError,
  callAuth,
  callTenant,
} from "@onepunch/client-core/server/api-client";
import { clientIp, isSafe } from "@onepunch/client-core/server/request-guard";
import {
  errorResponse,
  readJson,
  withClient,
} from "@onepunch/client-core/server/with-client";
import { targetOf } from "@/server/client-api";

/** Users, roles, invitations and activity of the client being worked in. The APIs decide what the person may do. */
async function handle(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const path = (await params).path.join("/");
  const { method } = request;
  let json: Record<string, unknown> | undefined;
  try {
    if (request.headers.get("content-type")?.startsWith("application/json"))
      json = await readJson<Record<string, unknown>>(request);
  } catch (error) {
    return errorResponse(error);
  }

  return withClient(request, async ({ token, client }) => {
    const target = targetOf(method, path, client.clientEntityId);
    if (!target) throw new ApiError(404, "That could not be found.");
    const query = target.path.includes("?") ? "" : request.nextUrl.search;
    // The client of an invitation is always the current one, whatever the page sent.
    const body =
      target.api === "auth" && json
        ? { ...json, clientEntityId: client.clientEntityId }
        : json;
    const options = {
      method,
      token,
      json: body,
      clientIp: clientIp(request.headers),
    };
    const data = await (target.api === "auth"
      ? callAuth(target.path, options)
      : callTenant(`${target.path}${query}`, options));
    // What was just changed may be anyone's access.
    if (!isSafe(method)) forgetAccess();
    return NextResponse.json(data ?? null);
  });
}

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
};
