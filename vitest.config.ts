import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts", "db/**/*.test.ts", "apps/**/*.test.ts"],
  },
});
