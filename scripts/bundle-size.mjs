// Bundle size report for pull requests: every pull request against main, and
// the release pull request against the last release.
//
//   bun scripts/bundle-size.mjs measure <repo dir> [out.json]
//   bun scripts/bundle-size.mjs compare <base.json> <head.json> <base label> <base description>
//
// `measure` bundles and minifies imports of the built `dist` of <repo dir> the
// way an app would, and gzips what loads up front: neither the framework nor
// anything behind a dynamic `import()` counts. This checkout's script measures
// both sides, so an older release is measured the same way as the current code.
// Build first.
// `compare` prints the Markdown comment: what changed, with the rest folded.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { FRAMEWORKS, packageEntries, readManifest, readModule } from "./dist.mjs";

const plugin = {
	name: "bundle-size",
	setup(build) {
		build.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({ contents: readModule(path), loader: "js" }));
		// Not split into chunks instead, as their names and order depend on where
		// the repo is, which changes the size by a few bytes at random.
		build.onResolve({ filter: /./ }, ({ path, kind }) =>
			kind === "dynamic-import" ? { path, external: true } : undefined,
		);
	},
};

/** The usual ways to import a framework package, as the columns of its table. */
const IMPORTS = [
	{ label: "One provider", exported: "Turnstile", subpath: "/provider/turnstile" },
	// Bigger than the column before when a package is not tree-shakeable.
	{ label: "One from `/provider`", exported: "Turnstile", subpath: "/provider" },
	{ label: "`BetterCaptcha`", exported: "BetterCaptcha", subpath: "" },
];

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
			target: "browser",
			minify: true,
			define: { "process.env.NODE_ENV": '"production"' },
			external: peers.flatMap((peer) => [peer, `${peer}/*`]),
			plugins: [plugin],
		});
		return gzipSync(await outputs[0].text()).byteLength;
	} catch (error) {
		console.error(`Left out ${statement} from "${specifier}":`, error);
	} finally {
		rmSync(temp, { recursive: true, force: true });
	}
}

/** Sizes by row and column: `{ react: { "One provider": 2975 } }`. */
async function measure(repo) {
	const frameworks = {};
	for (const name of FRAMEWORKS) {
		frameworks[name] = {};
		for (const { label, exported, subpath } of IMPORTS) {
			const specifier = `@better-captcha/${name}${subpath}`;
			frameworks[name][label] = await measureImport(repo, name, `import { ${exported} as used }`, specifier);
		}
	}
	const providers = {};
	for (const [specifier] of packageEntries(repo, "core")) {
		const provider = specifier.split("/providers/")[1];
		if (provider) providers[provider] = { Size: await measureImport(repo, "core", "import * as used", specifier) };
	}
	return { frameworks, providers };
}

const kb = (bytes) => `${(bytes / 1024).toFixed(2)} KB`;

function cell(base, head) {
	if (head === undefined) return base === undefined ? "–" : "removed";
	if (base === undefined) return `${kb(head)} 🆕`;
	const diff = head - base;
	if (diff === 0) return kb(head);
	const size = Math.abs(diff) < 1024 ? `${Math.abs(diff)} B` : kb(Math.abs(diff));
	const percent = Math.abs((diff / base) * 100).toFixed(1);
	return `${kb(head)} ${diff > 0 ? `🔺 +${size} (+${percent}%)` : `🟢 -${size} (-${percent}%)`}`;
}

/** Empty when `onlyChanged` leaves no rows. */
function table(label, base, head, onlyChanged) {
	const names = [...new Set([...Object.keys(head), ...Object.keys(base)])];
	const columns = Object.keys(Object.values(head)[0]);
	const rows = names
		.filter((name) => !onlyChanged || columns.some((column) => base[name]?.[column] !== head[name]?.[column]))
		.map((name) => [name, ...columns.map((column) => cell(base[name]?.[column], head[name]?.[column]))]);
	if (!rows.length) return "";
	return [[label, ...columns], [":--", ...columns.map(() => "--:")], ...rows]
		.map((row) => `| ${row.join(" | ")} |`)
		.join("\n");
}

const tables = (base, head, onlyChanged) =>
	[
		table("Framework", base.frameworks, head.frameworks, onlyChanged),
		table("Provider alone", base.providers, head.providers, onlyChanged),
	]
		.filter(Boolean)
		.join("\n\n");

const [command, ...args] = process.argv.slice(2);

if (command === "measure") {
	const report = JSON.stringify(await measure(resolve(args[0])), null, 2);
	if (args[1]) writeFileSync(args[1], report);
	else console.log(report);
} else if (command === "compare") {
	const [base, head] = args.slice(0, 2).map((path) => JSON.parse(readFileSync(path, "utf8")));
	console.log(`<!-- bundle-size-report -->
## 📦 Bundle size

Gzipped, without the framework itself. Compared with ${args[3]}, \`${args[2]}\`.

${tables(base, head, true) || "No changes."}

<details>
<summary>All sizes</summary>

${tables(head, head)}

</details>`);
} else {
	console.error(
		"Usage: bundle-size.mjs measure <repo> [out.json] | compare <base.json> <head.json> <label> <description>",
	);
	process.exit(1);
}
