import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { CLIENT_CHANGED, CLIENT_HEADER } from "../codes";
import {
  chooseClient,
  clientsOf,
  noClientError,
  type ClientAccess,
} from "./access";
import { ApiError } from "./api-client";
import { needsRefresh, refresh } from "./refresh";
import { checkRequest, isSafe } from "./request-guard";
import {
  CLIENT_COOKIE,
  SESSION_COOKIE,
  clearSession,
  openSession,
  whyNoSession,
  writeSession,
  type Session,
} from "./session";
import { failureOf, logSession } from "./session-log";

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError)
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  // A fault in this server itself. The browser gets a general line, so the reason must reach the log.
  console.error("Unexpected error in the client shell server", error);
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}

/** The request's body, or a refusal when it isn't a JSON object. */
export async function readJson<T extends object>(
  request: Request,
): Promise<Partial<T>> {
  try {
    const body: unknown = await request.json();
    if (typeof body === "object" && body !== null && !Array.isArray(body))
      return body as Partial<T>;
  } catch {
    // Falls through to the refusal.
  }
  throw new ApiError(400, "The request could not be read.");
}

/** Runs a signed-out action (sign-in, password reset): refuses cross-site requests and words failures. */
export async function guarded(
  request: NextRequest,
  run: () => Promise<NextResponse>,
): Promise<NextResponse> {
  const refused = checkRequest(request.method, request.headers);
  if (refused) return NextResponse.json({ error: refused }, { status: 403 });
  try {
    return await run();
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Runs something for the signed-in person. Renews tokens that are about to run out, tries once more when an API refuses a token that
 * looked valid, and stores renewed tokens whatever the outcome (the old ones are spent). `run` may be called twice, so read the
 * request's body before calling this.
 */
export async function withSession(
  request: NextRequest,
  run: (session: Session) => Promise<NextResponse>,
): Promise<NextResponse> {
  const refused = checkRequest(request.method, request.headers);
  if (refused) return NextResponse.json({ error: refused }, { status: 403 });

  let session = await openSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    logSession("refused: no session", {
      at: request.nextUrl.pathname,
      ...(await whyNoSession(
        request.cookies.get(SESSION_COOKIE)?.value,
        request.headers.get("cookie"),
      )),
    });
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  let renewed = false;
  const renew = async (current: Session) => {
    session = await refresh(current);
    renewed = true;
    return session;
  };

  try {
    if (needsRefresh(session)) session = await renew(session);
    let response: NextResponse;
    try {
      response = await run(session);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401) || renewed)
        throw error;
      response = await run(await renew(session));
    }
    // An action that ended the session has already said so in its answer.
    if (renewed && !response.cookies.get(SESSION_COOKIE))
      await writeSession(response, session);
    return response;
  } catch (error) {
    const response = errorResponse(error);
    if (error instanceof ApiError && error.status === 401) {
      // Refused by AuthApi while renewing, or by an API even with a renewed token.
      logSession("ended: refused", {
        at: request.nextUrl.pathname,
        account: session?.account.id,
        renewed: renewed ? "yes" : "no",
        ...failureOf(error),
      });
      clearSession(response);
    } else if (renewed) await writeSession(response, session);
    return response;
  }
}

export interface ClientContext {
  session: Session;
  token: string;
  client: ClientAccess;
  clients: ClientAccess[];
}

/**
 * Runs something in the client the person is working in. A page says which client it was made for; when that is no longer the current
 * one (they switched in another tab) the request is refused, so nothing is saved to the wrong client. Reads may leave it out (a plain
 * download link can't send a header), changes may not.
 */
export function withClient(
  request: NextRequest,
  run: (context: ClientContext) => Promise<NextResponse>,
): Promise<NextResponse> {
  return withSession(request, async (session) => {
    const clients = await clientsOf(session);
    const client = chooseClient(
      clients,
      request.cookies.get(CLIENT_COOKIE)?.value,
    );
    if (!client) throw noClientError(clients);

    const pageClient = request.headers.get(CLIENT_HEADER);
    if (
      pageClient
        ? pageClient !== client.clientEntityId
        : !isSafe(request.method)
    )
      throw new ApiError(
        409,
        "You switched to another client. The page will reload.",
        CLIENT_CHANGED,
      );

    return run({ session, token: session.accessToken, client, clients });
  });
}
