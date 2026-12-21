import { defineConfig } from "tsdown";

export default defineConfig({
	entry: [
		"src/index.ts",
		"src/provider.ts",
		"src/registry.ts",
		"src/utils/load-script.ts",
		"src/utils/theme.ts",
		"src/utils/build-plugin-utils.ts",
		"src/providers/*/index.ts",
	],
	platform: "browser",
	// Newer syntax, such as `??=`, would drop browsers this still runs in.
	target: "es2020",
	format: "esm",
	dts: true,
	clean: true,
	outDir: "./dist",
	ignoreWatch: [".turbo"],
});
