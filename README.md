# onepunch-client-shell

One sign-in for a client's people, and the frame every client app shares. The client-side counterpart of `onepunch-platform`.

| Folder                 | What it is                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `apps/client-admin`    | **Client Admin** (Next.js, port 3400): sign-in, invitations, app tiles, users, roles, activity log, profile         |
| `packages/client-core` | Session, access lookup and request signing (`server/*`); app list, request helper and brand palette for the browser |
| `packages/client-ui`   | `ClientShell`: sidebar, header, app switcher, client switcher, theme and company branding                           |

The apps beside it live in their own repos: Client Portal (`client-portal`, port 3300) and OnePatrol (`onepatrol/patrol-ui`, port 5176).

## How it fits together

- **One session.** An encrypted cookie, `cs_session`, holds the tokens. Every app's server reads it with the same `SESSION_SECRET`; no token reaches a browser script. `cs_client` remembers the client being worked in and is only ever a hint.
- **Who may do what** comes from Tenant Service (`client-shell/me`), remembered for 20 seconds. The APIs check every request themselves.
- **An app is offered** when the company's plan includes it, it is switched on for the client, and the person holds one of its permissions. Client Admin is always there.
- **Switching client in one tab** doesn't silently move the others: a page says which client it was made for (`X-Client-Id`), and a change from an outdated page is refused with 409 and reloads it.
- **OnePatrol** has no server of its own. Its address forwards `/api/session*`, `/api/patrol/*` and `/api/branding/*` to Client Admin, and `/hubs/patrol` (live alerts) to one-patrol-api. Someone it can't serve goes through `/api/session/sign-in`, which sends them to sign in, to an app open to them, or to a page saying they have no access.
- **HRIS switches OnePatrol on** per client: Clients › Client Settings › Client apps. It can also invite the client's first administrator there.

## Run it

```bash
pnpm install
cp apps/client-admin/.env.example apps/client-admin/.env.local   # then fill it in
pnpm dev
```

It needs AuthApi (with `PortalAuth:ShellServiceKey` equal to `SHELL_SIGNING_KEY`, and `PortalAuth:ClientShellUrl`) and Tenant Service. hrms-api is optional: it provides the company's name, color and logo.

## Checks

```bash
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test:run
pnpm build && pnpm test:e2e   # Chrome, against stand-in APIs; no database needed
```

## Deploying

- Put all client apps under one parent domain that nothing else uses, for example `*.client.onepunch.site`, and set it as `SESSION_COOKIE_DOMAIN` (`client.onepunch.site`). Not `onepunch.site`: the cookie would also be sent to the staff apps.
- Keep `PortalAuth:ReuseGraceSeconds` in AuthApi above 0. Several servers renew the same session, and it lets them.
- The reverse proxy must pass `Host` (or `X-Forwarded-Host`) and append the visitor's address to `X-Forwarded-For`.

## Using the packages in another app

They ship TypeScript source. A Next.js app lists both in `transpilePackages`; a Vite app lists them in `optimizeDeps.exclude`. Import `@onepunch/client-ui/styles.css` after `tailwindcss`. Until they are published, depend on them with a `file:` path, as `client-portal` and `patrol-ui` do, and run `pnpm install --force` there after changing them. Stop that app's dev server first, in every checkout: on Windows it locks files pnpm shares between them, and a half-finished install leaves pages without their styles. A Docker build gets this repo as the named build context `client-shell`.
