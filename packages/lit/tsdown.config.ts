import { defineConfig } from "tsdown";
import providerComponents from "./build-plugin.ts";

export default defineConfig({
	entry: ["src/index.ts", "src/base-captcha.ts", "src/better-captcha.ts"],
	platform: "browser",
	format: ["esm"],
	dts: true,
	clean: true,
	sourcemap: true,
	ignoreWatch: [".turbo"],
	plugins: [providerComponents],
});
