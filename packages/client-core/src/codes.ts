// Machine-readable reasons a server of the client shell gives, so a page can react instead of only showing a message.

/** The page was rendered for another client than the one being worked in now (switched in another tab). */
export const CLIENT_CHANGED = "client_changed";
/** The company that serves the client is suspended. */
export const COMPANY_SUSPENDED = "company_suspended";
/** The person has no client they can work in. */
export const NO_CLIENT = "no_client";

/** The app isn't open for this person at this client: switched off, out of the company's plan, or their role lost it. */
export const APP_CLOSED = "app_closed";

/** Names the client a page was rendered for. */
export const CLIENT_HEADER = "X-Client-Id";
/** Proves a request was made by our own script, which a form on another site can't do. */
export const REQUESTED_WITH_HEADER = "X-Requested-With";
export const REQUESTED_WITH_VALUE = "client-shell";
