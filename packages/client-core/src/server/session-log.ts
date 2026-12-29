import "server-only";

/**
 * One line each time someone is treated as signed out, or nearly: without it a "I was suddenly signed out" can't be traced. Never pass
 * tokens, cookie values or query strings (emailed links carry tokens in theirs).
 */
export function logSession(
  event: string,
  details: Record<string, string | number | null | undefined> = {},
) {
  console.warn(`[session] ${event} ${JSON.stringify(details)}`);
}

/** What a failed call says about itself: its status, when it has one, and its message. */
export const failureOf = (error: unknown) => ({
  status: (error as { status?: number } | null)?.status,
  reason: error instanceof Error ? error.message : String(error),
});
