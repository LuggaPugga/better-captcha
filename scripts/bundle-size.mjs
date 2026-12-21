// Bundle size report for pull requests: every pull request against main, and
// the release pull request against the last release.
//
//   bun scripts/bundle-size.mjs measure <repo dir> [out.json]
//   bun scripts/bundle-size.mjs compare <base.json> <head.json> <base label> <base description>
//
// `measure` bundles and minifies imports of the built `dist` of <repo dir> the
// way an app would, without the framework itself, and sizes the entry plus the
// chunks it loads up front. This checkout's script measures both sides, so an
// older release is measured the same way as the current code. Build first.
// `compare` prints the Markdown comment.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { FRAMEWORKS, packageEntries, readManifest, readModule, staticFiles } from "./dist.mjs";

const sveltePlugin = {
	name: "svelte",
	setup(build) {
		build.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({ contents: readModule(path), loader: "js" }));
	},
};

/** What to import from which entry: `[package directory, export, specifier]`. */
const scenarios = FRAMEWORKS.flatMap((name) => [
	[name, "Turnstile", `@better-captcha/${name}/provider/turnstile`],
	// Bigger than the line above when a package is not tree-shakeable.
	[name, "Turnstile", `@better-captcha/${name}/provider`],
	[name, "BetterCaptcha", `@better-captcha/${name}`],
]);

/** `undefined` when the import does not exist there, as in an older release. */
async function measureImport(repo, name, statement, specifier) {
	const file = packageEntries(repo, name).find(([entry]) => entry === specifier)?.[1];
	if (!file) return;
	const peers = Object.keys(readManifest(repo, name).peerDependencies ?? {});
	const temp = mkdtempSync(join(tmpdir(), "bundle-size-"));
	try {
		const fixture = join(temp, "entry.js");
		writeFileSync(fixture, `${statement} from ${JSON.stringify(file)}; globalThis.size = used;`);
		const { outputs } = await Bun.build({
			entrypoints: [fixture],
			outdir: join(temp, "out"),
			target: "browser",
			splitting: true,
			minify: true,
			define: { "process.env.NODE_ENV": '"production"' },
			external: peers.flatMap((peer) => [peer, `${peer}/*`]),
			plugins: [sveltePlugin],
		});
		const size = { raw: 0, gzip: 0 };
		for (const path of staticFiles(outputs.find(({ kind }) => kind === "entry-point").path)) {
			const code = readFileSync(path);
			size.raw += code.byteLength;
			size.gzip += gzipSync(code).byteLength;
		}
		return size;
	} catch (error) {
		console.error(`Left out ${statement} from "${specifier}":`, error);
	} finally {
		rmSync(temp, { recursive: true, force: true });
	}
}

async function measure(repo) {
	const imports = {};
	for (const [name, exported, specifier] of scenarios) {
		const size = await measureImport(repo, name, `import { ${exported} as used }`, specifier);
		if (size) imports[`{ ${exported} } from "${specifier}"`] = size;
	}
	const providers = {};
	for (const [specifier] of packageEntries(repo, "core")) {
		const provider = specifier.split("/providers/")[1];
		if (provider) providers[provider] = await measureImport(repo, "core", "import * as used", specifier);
	}
	return { imports, providers };
}

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} KB`;

function delta(base, head) {
	if (base === undefined) return "🆕";
	const diff = head - base;
	if (diff === 0) return "–";
	const sign = diff > 0 ? "+" : "-";
	const size = Math.abs(diff) < 1024 ? `${Math.abs(diff)} B` : kb(Math.abs(diff));
	return `${diff > 0 ? "🔺" : "🟢"} ${sign}${size} (${sign}${Math.abs((diff / base) * 100).toFixed(1)}%)`;
}

function table(label, base, head) {
	const rows = [`| ${label} | Raw | Δ raw | Gzip | Δ gzip |`, "| :-- | --: | --: | --: | --: |"];
	for (const [name, { raw, gzip }] of Object.entries(head)) {
		const before = base[name];
		rows.push(`| \`${name}\` | ${kb(raw)} | ${delta(before?.raw, raw)} | ${kb(gzip)} | ${delta(before?.gzip, gzip)} |`);
	}
	for (const name of Object.keys(base)) {
		if (!(name in head)) rows.push(`| ~~\`${name}\`~~ | removed | | | |`);
	}
	return rows.join("\n");
}

const [command, ...args] = process.argv.slice(2);

if (command === "measure") {
	const report = JSON.stringify(await measure(resolve(args[0])), null, 2);
	if (args[1]) writeFileSync(args[1], report);
	else console.log(report);
} else if (command === "compare") {
	const [base, head] = args.slice(0, 2).map((path) => JSON.parse(readFileSync(path, "utf8")));
	console.log(`<!-- bundle-size-report -->
## 📦 Bundle size

Compared with ${args[3]}, \`${args[2]}\`.

### What an app ships

Each import bundled and minified the way an app would, with the chunks it loads up front. The framework itself is not counted.

${table("Import", base.imports, head.imports)}

<details>
<summary>Each provider on its own (<code>@better-captcha/core/providers/*</code>)</summary>

${table("Provider", base.providers, head.providers)}

</details>`);
} else {
	console.error("Usage: bundle-size.mjs measure <repo> [out.json] | compare <base.json> <head.json> <label> <description>");
	process.exit(1);
}
