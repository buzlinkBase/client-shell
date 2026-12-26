import path from "node:path";
import { defineConfig } from "vitest/config";

// Tests sit next to the code (*.test.ts). `server-only` throws outside a React server build, so tests get an empty stand-in.
const alias = {
  "server-only": path.resolve(import.meta.dirname, "vitest.server-only.ts"),
};

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "server",
          environment: "node",
          include: [
            "packages/client-core/**/*.test.ts",
            "apps/client-admin/src/server/**/*.test.ts",
          ],
          exclude: ["**/node_modules/**"],
        },
      },
      {
        resolve: {
          alias: {
            ...alias,
            "@": path.resolve(import.meta.dirname, "apps/client-admin/src"),
          },
        },
        test: {
          name: "browser",
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
          include: [
            "packages/client-ui/**/*.test.{ts,tsx}",
            "apps/client-admin/src/{app,lib}/**/*.test.{ts,tsx}",
          ],
          exclude: ["**/node_modules/**"],
        },
      },
    ],
  },
});
