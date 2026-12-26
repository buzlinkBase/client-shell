import { defineConfig } from "@playwright/test";

const PORT = 3410;
const SHELL_SIGNING_KEY = "browser-tests-only";

// Client Admin against stand-in APIs (e2e/fake-apis.mjs), on ports of its own so a running dev set-up isn't touched.
// Browser tests are named *.e2e.ts so that Vitest doesn't collect them.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  // The stand-ins hold one shared state.
  workers: 1,
  // The installed Google Chrome, so no browser download is needed.
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
      grep: /@phone/,
    },
  ],
  webServer: [
    {
      command: "node e2e/fake-apis.mjs",
      url: "http://localhost:3499/health",
      env: { SHELL_SIGNING_KEY },
    },
    {
      // A production build: run `pnpm build` first.
      command: `pnpm --filter client-admin exec next start --port ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      timeout: 60_000,
      env: {
        SESSION_SECRET: Buffer.alloc(32, 1).toString("base64"),
        COOKIE_SECURE: "false",
        AUTH_API_URL: "http://localhost:3499",
        TENANT_API_URL: "http://localhost:3499",
        SHELL_SIGNING_KEY,
        PORTAL_API_URL: "",
        PATROL_API_URL: "http://localhost:3499/patrol",
        CLIENT_ADMIN_URL: `http://localhost:${PORT}`,
        CLIENT_PORTAL_URL: "http://localhost:3498",
        ONE_PATROL_URL: "http://localhost:5176",
      },
    },
  ],
});
