import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { env: { MN_SALES: "1" }, fileParallelism: false, testTimeout: 20000, hookTimeout: 30000 },
});
