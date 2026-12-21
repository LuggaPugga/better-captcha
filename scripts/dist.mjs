// The built packages as the size and browser support reports read them.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

export const FRAMEWORKS = ["react", "preact", "vue", "svelte", "solidjs", "qwik", "lit"];

/** Runs in builds only, or repeats another entry. */
const LEFT_OUT = ["@better-captcha/core/utils/build-plugin-utils", "@better-captcha/core/src/registry"];

// Both sides of a comparison use this checkout's compiler, so that a Svelte
// update alone does not show up as a change.
const { compile } = createRequire(new URL("../packages/svelte/package.json", import.meta.url))("svelte/compiler");

export const readManifest = (repo, name) =>
	JSON.parse(readFileSync(join(repo, "packages", name, "package.json"), "utf8"));

/** A module as JavaScript. Svelte components ship as source, so they are compiled first. */
export function readModule(file) {
	const code = readFileSync(file, "utf8");
	if (!file.endsWith(".svelte")) return code;
	return compile(code, { filename: file, generate: "client", dev: false }).js.code;
}

/** Every JavaScript entry of a built package, as `[specifier, file]`, with `*` exports filled in. */
export function packageEntries(repo, name) {
	const dir = resolve(repo, "packages", name);
	const pkg = readManifest(repo, name);
	const entries = [];
	for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
		const path = typeof target === "string" ? target : (target.import ?? target.default);
		if (!/\.m?js$/.test(path ?? "")) continue;
		const [before, after] = path.split("*");
		const names = after === undefined ? [""] : matches(resolve(dir, before), after);
		for (const match of names) {
			const specifier = `${pkg.name}${subpath.slice(1).replace("*", match)}`;
			const file = resolve(dir, path.replace("*", match));
			if (existsSync(file) && !LEFT_OUT.includes(specifier)) entries.push([specifier, file]);
		}
	}
	return entries;
}

/** What `*` stands for in `<dir>/*<after>`. */
function matches(dir, after) {
	if (!existsSync(dir)) return [];
	const names = readdirSync(dir).sort();
	return after.startsWith("/") ? names : names.filter((n) => n.endsWith(after)).map((n) => n.slice(0, -after.length));
}

/**
 * The entry file and every file it imports statically. Dynamic `import()` is
 * left out, as it loads only when called. `resolvePackage` can return the file
 * of a package import to follow it too.
 */
export function staticFiles(entry, resolvePackage = () => undefined, seen = new Set()) {
	if (seen.has(entry)) return seen;
	seen.add(entry);
	// Minifiers drop the space: `from"./chunk.js"`.
	for (const [, specifier] of readModule(entry).matchAll(/(?:\bfrom|\bimport)\s*["']([^"']+)["']/g)) {
		const file = specifier.startsWith(".") ? resolve(entry, "..", specifier) : resolvePackage(specifier);
		if (file) staticFiles(file, resolvePackage, seen);
	}
	return seen;
}
