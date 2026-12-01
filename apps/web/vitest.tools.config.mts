import path from "node:path";
import { defineConfig } from "vitest/config";

/** Release tooling that writes repository files. Run explicitly, never as part of `pnpm test`. */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["tools/**/*.tool.ts"],
  },
});
