import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next.js supplies this marker at build time. It does nothing in tests.
      "server-only": path("./tests/empty.ts"),
    },
  },
});
