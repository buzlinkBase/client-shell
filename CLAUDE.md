# onepunch-client-shell

Client Admin and the packages shared by every client app. See README.md for how it fits together.

## Rules

- **Tokens stay on the server.** Nothing under `client-core/server` may be imported by a client component (`server-only` enforces it). `ShellView` is what the browser may know.
- **Every request that acts for a client goes through `withClient`**, which renews tokens, checks the client and refuses outdated pages. Read the request's body before calling it: it may run its callback twice.
- **The current client comes from `withClient` or `requireView`, never from what the page sent.** The cookie is a hint.
- **The browser calls our server through `request`** (`client-core/browser/shell-client`), which adds the headers above.
- **Client Admin passes on only what is listed** in `src/server/client-api.ts` and `src/server/patrol-api.ts`.
- **No app-specific code in the packages.** An app passes its pages, link component and extras to `ClientShell` as props. The apps use different routers.
- Adding an app: an entry in `client-core/apps/apps.ts`, its address in `server/env.ts`, an icon in `client-ui/shell/app-switcher.tsx`, and its product in Tenant Service's `ClientAppService`.
- `client-core/theme/brand-palette.ts` is a copy of the platform's. Keep the two in step.
- Relative imports inside a package; `@/` only inside the app. `client-ui` may import `client-core`, never the reverse.

## Conventions (same as `platform`)

- Names are kebab-case, enforced by the pre-commit hook.
- No inline `style` props. Every navigation entry has an icon.
- User-facing text says "company", never "tenant" or "agency".
- Date ranges use `MobileRangePicker` once a page needs one.
- Write code that passes `pnpm typecheck`, `pnpm lint` and `pnpm format:check`. Tests sit next to the code; browser tests are `e2e/*.e2e.ts`.
