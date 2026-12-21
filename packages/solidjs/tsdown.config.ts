import { defineConfig } from "tsdown";
import { providerComponents, solidCompiler } from "./build-plugin.ts";

export default defineConfig({
	entry: ["src/index.ts", "src/base-captcha.tsx", "src/better-captcha.tsx"],
	platform: "browser",
	format: ["esm"],
	dts: true,
	clean: true,
	sourcemap: true,
	ignoreWatch: [".turbo"],
	plugins: [solidCompiler, providerComponents],
});
