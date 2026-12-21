import { defineConfig } from "tsdown";
import { providerComponents, svelteSources } from "./build-plugin.ts";

export default defineConfig({
	entry: ["src/index.ts", "src/composables/use-captcha.ts"],
	platform: "browser",
	format: ["esm"],
	dts: true,
	clean: true,
	sourcemap: true,
	ignoreWatch: [".turbo"],
	plugins: [svelteSources, providerComponents],
});
