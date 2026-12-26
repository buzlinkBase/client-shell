import path from "node:path";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// The browser only ever talks to this app, never to the APIs.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const root = path.resolve(import.meta.dirname, "../..");

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  // The shared packages ship TypeScript source.
  transpilePackages: ["@onepunch/client-core", "@onepunch/client-ui"],
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    const always = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      // Invitation and reset links carry a token in the address, so it must never be passed on.
      { key: "Referrer-Policy", value: "no-referrer" },
    ];
    return [
      {
        source: "/((?!api/).*)",
        headers: [
          ...always,
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      { source: "/api/:path*", headers: always },
    ];
  },
};

export default config;
