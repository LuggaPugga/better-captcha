import { qwikVite } from "@builder.io/qwik/optimizer";
import { defineConfig } from "vite";
import { providerComponents } from "./build-plugin";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    outDir: "dist",
    target: "es2020",
    lib: {
      entry: "./src/index.ts",
      formats: ["es", "cjs"],
      fileName: (format, entryName) =>
        `${entryName}.qwik.${format === "es" ? "mjs" : "cjs"}`,
    },
    rollupOptions: {
      external: [/^@better-captcha\/core/, /^@builder\.io\/qwik/],
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
      },
    },
  },
  plugins: [qwikVite(), providerComponents],
});
