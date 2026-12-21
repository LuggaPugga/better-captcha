import { defineConfig } from "fumadocs-mdx/config";
import {
	createFileSystemGeneratorCache,
	createGenerator,
	remarkAutoTypeTable,
} from "fumadocs-typescript";

const generator = createGenerator({
	// recommended: choose a directory for cache
	cache: createFileSystemGeneratorCache(".next/fumadocs-typescript"),
});

export default defineConfig({
	mdxOptions: {
		remarkNpmOptions: {
			persist: {
				id: "npm-install",
			},
		},
		remarkPlugins: [[remarkAutoTypeTable, { generator }]],
	},
});
