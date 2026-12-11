import { defineConfig } from "vitest/config";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "react-native": "react-native-web" } },
  test: { environment: "node", include: ["src/**/*.test.{ts,tsx}"] },
});
