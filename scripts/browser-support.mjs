// The oldest browsers each published entry point runs in, worked out from the
// syntax and browser APIs its built `dist` uses and MDN's compatibility data.
//
//   bun scripts/browser-support.mjs measure <repo dir> [out.json]
//   bun scripts/browser-support.mjs compare <base.json> <head.json> <base label> <base description>
//
// `measure` prints the table, or writes the report `compare` reads. `compare`
// prints the Markdown comment for a pull request, like `bundle-size.mjs`.
// Nothing is enforced: the report only shows when a change moves a minimum.
// Build first.
//
// APIs the code only uses after checking for them are listed in
// `browser-support.json`, so they do not count.
//
// What it sees: syntax, globals, and members of globals (`Object.hasOwn`,
// `navigator.sendBeacon`). A method called on a value is only known by name,
// from INSTANCE_METHODS. An entry includes the parts of `@better-captcha/core`
// it imports up front; dependencies from npm and the scripts of the captcha
// vendors are not measured. `BetterCaptcha` loads its provider on demand, so
// look at that provider's own entry too.
import { readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import bcd from "@mdn/browser-compat-data" with { type: "json" };
import { parse } from "acorn";
import { FRAMEWORKS, packageEntries, readModule, staticFiles } from "./dist.mjs";

const BROWSERS = { chrome: "Chrome", firefox: "Firefox", safari: "Safari" };
const CONFIG = JSON.parse(
	readFileSync(new URL("../browser-support.json", import.meta.url), "utf8"),
);

// Newer syntax fails to parse, so nothing this script has no rule for passes.
const ECMA_VERSION = 2022;

/** Syntax above the floor every entry has as an ES module. */
const SYNTAX = {
	module: ["javascript.statements.import", "ES modules"],
	objectSpread: [
		"javascript.operators.spread.spread_in_object_literals",
		"object spread",
	],
	objectRest: [
		"javascript.operators.destructuring.rest_in_objects",
		"object rest",
	],
	asyncFunction: ["javascript.operators.async_function", "async functions"],
	asyncGenerator: [
		"javascript.operators.async_generator_function",
		"async generators",
	],
	forAwait: ["javascript.statements.for_await_of", "for await"],
	exponent: ["javascript.operators.exponentiation", "`**`"],
	catchBinding: [
		"javascript.statements.try_catch.optional_catch_binding",
		"catch without a binding",
	],
	optionalChaining: ["javascript.operators.optional_chaining", "`?.`"],
	nullish: ["javascript.operators.nullish_coalescing", "`??`"],
	bigint: ["javascript.builtins.BigInt", "BigInt literals"],
	dynamicImport: ["javascript.operators.import", "`import()`"],
	importMeta: ["javascript.operators.import_meta", "`import.meta`"],
	exportNamespace: ["javascript.statements.export.namespace", "`export * as`"],
	"??=": ["javascript.operators.nullish_coalescing_assignment", "`??=`"],
	"||=": ["javascript.operators.logical_or_assignment", "`||=`"],
	"&&=": ["javascript.operators.logical_and_assignment", "`&&=`"],
	"**=": ["javascript.operators.exponentiation_assignment", "`**=`"],
	numericSeparator: [
		"javascript.grammar.numeric_separators",
		"numeric separators",
	],
	publicField: ["javascript.classes.public_class_fields", "class fields"],
	staticField: [
		"javascript.classes.static.class_fields",
		"static class fields",
	],
	privateField: [
		"javascript.classes.private_class_fields",
		"`#private` fields",
	],
	privateMethod: [
		"javascript.classes.private_class_methods",
		"`#private` methods",
	],
	privateIn: ["javascript.classes.private_class_fields_in", "`#private in`"],
	staticBlock: [
		"javascript.classes.static.initialization_blocks",
		"static blocks",
	],
	topLevelAwait: ["javascript.operators.await.top_level", "top-level await"],
	regexLookbehind: [
		"javascript.regular_expressions.lookbehind_assertion",
		"regex lookbehind",
	],
	regexNamedGroup: [
		"javascript.regular_expressions.named_capturing_group",
		"regex named groups",
	],
	regexUnicodeProperty: [
		"javascript.regular_expressions.unicode_character_class_escape",
		"regex `\\p{}`",
	],
	regexDotAll: ["javascript.builtins.RegExp.dotAll", "regex `s` flag"],
	regexIndices: ["javascript.builtins.RegExp.hasIndices", "regex `d` flag"],
};

/** Globals that are an instance of an interface, whose members they have. */
const SINGLETONS = {
	navigator: "Navigator",
	document: "Document",
	location: "Location",
	history: "History",
	performance: "Performance",
	crypto: "Crypto",
	screen: "Screen",
	localStorage: "Storage",
	sessionStorage: "Storage",
};
const WINDOW_NAMES = new Set(["window", "globalThis", "self"]);

/**
 * Methods recognised by name alone when called on any value, as the type of
 * the value is not known. Add newer ones here as the code starts using them.
 */
const INSTANCE_METHODS = {
	at: "javascript.builtins.Array.at",
	flat: "javascript.builtins.Array.flat",
	flatMap: "javascript.builtins.Array.flatMap",
	findLast: "javascript.builtins.Array.findLast",
	findLastIndex: "javascript.builtins.Array.findLastIndex",
	toSorted: "javascript.builtins.Array.toSorted",
	toReversed: "javascript.builtins.Array.toReversed",
	toSpliced: "javascript.builtins.Array.toSpliced",
	replaceAll: "javascript.builtins.String.replaceAll",
	matchAll: "javascript.builtins.String.matchAll",
	trimStart: "javascript.builtins.String.trimStart",
	trimEnd: "javascript.builtins.String.trimEnd",
	padStart: "javascript.builtins.String.padStart",
	padEnd: "javascript.builtins.String.padEnd",
	isWellFormed: "javascript.builtins.String.isWellFormed",
	finally: "javascript.builtins.Promise.finally",
	composedPath: "api.Event.composedPath",
	stream: "api.Blob.stream",
	pipeThrough: "api.ReadableStream.pipeThrough",
	replaceChildren: "api.Element.replaceChildren",
	checkVisibility: "api.Element.checkVisibility",
	requestSubmit: "api.HTMLFormElement.requestSubmit",
	throwIfAborted: "api.AbortSignal.throwIfAborted",
};

const compat = (path) =>
	path.split(".").reduce((node, key) => node?.[key], bcd)?.__compat;
const support = (path) => compat(path)?.support;

/** "15.4" as [15, 4]. */
const parts = (version) => version.split(".").map(Number);

function compare(a, b) {
	if (a === b) return 0;
	if (a === null || b === null) return a === null ? 1 : -1;
	const [x, y] = [parts(a), parts(b)];
	for (let i = 0; i < Math.max(x.length, y.length); i++) {
		const diff = (x[i] ?? 0) - (y[i] ?? 0);
		if (diff) return diff;
	}
	return 0;
}

/**
 * The first version with full, unflagged support: "0" when it always had it,
 * null when it never did. Partial implementations do not count.
 */
function firstVersion(statement) {
	let first = null;
	for (const entry of [statement ?? []].flat()) {
		const added = entry.version_added;
		if (
			!added ||
			entry.version_removed ||
			entry.flags ||
			entry.prefix ||
			entry.alternative_name ||
			entry.partial_implementation
		)
			continue;
		const version = added === true ? "0" : added.replace(/^≤/, "");
		if (first === null || compare(version, first) < 0) first = version;
	}
	return first;
}

const isOptional = (path) =>
	Object.keys(CONFIG.optional).some(
		(prefix) => path === prefix || path.startsWith(`${prefix}.`),
	);

/** Names a file binds anywhere, so they are not mistaken for globals. */
function declaredNames(ast) {
	const names = new Set();
	const bind = (node) => {
		if (!node) return;
		if (node.type === "Identifier") names.add(node.name);
		else if (node.type === "ObjectPattern")
			for (const property of node.properties)
				bind(property.type === "RestElement" ? property : property.value);
		else if (node.type === "ArrayPattern") node.elements.forEach(bind);
		else if (node.type === "AssignmentPattern") bind(node.left);
		else if (node.type === "RestElement") bind(node.argument);
	};
	walk(ast, (node) => {
		if (node.type === "VariableDeclarator") bind(node.id);
		else if (node.type === "CatchClause") bind(node.param);
		else if (node.type === "ImportDeclaration")
			for (const specifier of node.specifiers) bind(specifier.local);
		else if (/^(?:Function|Class|ArrowFunction)/.test(node.type)) {
			bind(node.id);
			node.params?.forEach(bind);
		}
	});
	return names;
}

/** Calls `visit(node, parent, key, functionDepth)` for every node. */
function walk(node, visit, parent = null, key = "", depth = 0) {
	visit(node, parent, key, depth);
	const inner = /Function/.test(node.type) ? depth + 1 : depth;
	for (const [childKey, child] of Object.entries(node)) {
		if (childKey === "loc" || !child || typeof child !== "object") continue;
		for (const item of [child].flat())
			if (item && typeof item.type === "string")
				walk(item, visit, node, childKey, inner);
	}
}

/** True for an identifier that reads a variable, not one that names a member. */
function isReference(parent, key) {
	const { type, computed } = parent;
	if (type === "MemberExpression") return key !== "property" || computed;
	if (/^(?:Property|MethodDefinition|PropertyDefinition)$/.test(type))
		return key !== "key" || computed;
	return !/^(?:Import|Export|Labeled|Break|Continue)/.test(type);
}

/** Every feature a file uses: `{ path, label, at }`, with `at` a line number. */
function featuresOf(file) {
	const code = readModule(file);
	let ast;
	try {
		ast = parse(code, {
			ecmaVersion: ECMA_VERSION,
			sourceType: "module",
			locations: true,
		});
	} catch (error) {
		throw new Error(
			`${file}: ${error.message}\nSyntax newer than ES${ECMA_VERSION}: add a rule for it to scripts/browser-support.mjs, then raise ECMA_VERSION.`,
		);
	}
	const declared = declaredNames(ast);
	const features = [];
	const add = (path, label, node) => {
		if (!support(path)) return;
		const url = compat(path).mdn_url;
		features.push({ path, label, url, at: node.loc.start.line });
	};
	const syntax = (name, node) => add(...SYNTAX[name], node);
	const isGlobal = (node) =>
		node.type === "Identifier" && !declared.has(node.name);
	/** A global, however it is reached: `fetch`, `window.fetch`. */
	const addGlobal = (name, node) => {
		for (const path of [
			`javascript.builtins.${name}`,
			`api.${name}`,
			`api.Window.${name}`,
		])
			add(path, `\`${name}\``, node);
	};
	/** A member of a global: `Object.hasOwn`, `navigator.sendBeacon`. */
	const addMember = (object, name, node) => {
		const owner = SINGLETONS[object] ?? object;
		for (const path of [
			`javascript.builtins.${owner}.${name}`,
			`api.${owner}.${name}_static`,
			`api.${owner}.${name}`,
		])
			add(path, `\`${object}.${name}\``, node);
	};

	syntax("module", ast);
	walk(ast, (node, parent, key, depth) => {
		switch (node.type) {
			case "Identifier":
				if (parent && isReference(parent, key) && isGlobal(node))
					addGlobal(node.name, node);
				break;
			case "MemberExpression": {
				const { object, property, computed } = node;
				if (computed || property.type !== "Identifier") break;
				if (isGlobal(object)) {
					if (WINDOW_NAMES.has(object.name)) addGlobal(property.name, node);
					else addMember(object.name, property.name, node);
				}
				const method = INSTANCE_METHODS[property.name];
				if (
					method &&
					Object.hasOwn(INSTANCE_METHODS, property.name) &&
					parent.type === "CallExpression" &&
					key === "callee"
				)
					add(method, `\`.${property.name}()\``, node);
				break;
			}
			case "NewExpression":
				if (isGlobal(node.callee))
					add(
						`api.${node.callee.name}.${node.callee.name}`,
						`\`new ${node.callee.name}()\``,
						node,
					);
				break;
			case "SpreadElement":
				if (parent.type === "ObjectExpression") syntax("objectSpread", node);
				break;
			case "RestElement":
				if (parent.type === "ObjectPattern") syntax("objectRest", node);
				break;
			case "FunctionDeclaration":
			case "FunctionExpression":
			case "ArrowFunctionExpression":
				if (node.async)
					syntax(node.generator ? "asyncGenerator" : "asyncFunction", node);
				break;
			case "ForOfStatement":
				if (node.await) syntax("forAwait", node);
				break;
			case "AwaitExpression":
				if (!depth) syntax("topLevelAwait", node);
				break;
			case "CatchClause":
				if (!node.param) syntax("catchBinding", node);
				break;
			case "ChainExpression":
				syntax("optionalChaining", node);
				break;
			case "LogicalExpression":
				if (node.operator === "??") syntax("nullish", node);
				break;
			case "BinaryExpression":
				if (node.operator === "**") syntax("exponent", node);
				if (node.left.type === "PrivateIdentifier") syntax("privateIn", node);
				break;
			case "AssignmentExpression":
				if (Object.hasOwn(SYNTAX, node.operator)) syntax(node.operator, node);
				break;
			case "ImportExpression":
				syntax("dynamicImport", node);
				break;
			case "MetaProperty":
				if (node.meta.name === "import") syntax("importMeta", node);
				break;
			case "ExportAllDeclaration":
				if (node.exported) syntax("exportNamespace", node);
				break;
			case "PropertyDefinition":
				if (node.key.type === "PrivateIdentifier") syntax("privateField", node);
				else syntax("publicField", node);
				if (node.static) syntax("staticField", node);
				break;
			case "MethodDefinition":
				if (node.key.type === "PrivateIdentifier")
					syntax("privateMethod", node);
				break;
			case "StaticBlock":
				syntax("staticBlock", node);
				break;
			case "Literal":
				if (node.bigint) syntax("bigint", node);
				else if (typeof node.value === "number" && node.raw.includes("_"))
					syntax("numericSeparator", node);
				else if (node.regex) {
					const { pattern, flags } = node.regex;
					if (/\(\?<[=!]/.test(pattern)) syntax("regexLookbehind", node);
					if (/\(\?<[^=!]/.test(pattern)) syntax("regexNamedGroup", node);
					if (/\\p\{/i.test(pattern)) syntax("regexUnicodeProperty", node);
					if (flags.includes("s")) syntax("regexDotAll", node);
					if (flags.includes("d")) syntax("regexIndices", node);
				}
				break;
		}
	});
	return features;
}

/** Per entry and browser: the version it needs and the features that set it. */
function measure(repo) {
	const core = new Map(packageEntries(repo, "core"));
	const all = [
		...core,
		// A framework's `provider/<name>` is its `.` entry plus that provider in core.
		...FRAMEWORKS.flatMap((name) => packageEntries(repo, name)).filter(([name]) => !name.includes("/provider/")),
	];
	const cache = new Map();
	const features = (path) => {
		if (!cache.has(path)) cache.set(path, featuresOf(path));
		return cache.get(path);
	};
	const entries = {};
	for (const [name, entry] of all) {
		const used = [...staticFiles(entry, (specifier) => core.get(specifier))].flatMap((path) =>
			features(path).map((feature) => ({
				...feature,
				at: `${relative(repo, path)}:${feature.at}`,
			})),
		);
		const result = {};
		for (const browser of Object.keys(BROWSERS)) {
			let version = "0";
			let because = [];
			for (const feature of used) {
				if (isOptional(feature.path)) continue;
				const needs = firstVersion(support(feature.path)[browser]);
				const diff = compare(needs, version);
				if (diff > 0) [version, because] = [needs, []];
				if (diff >= 0 && !because.some(({ path }) => path === feature.path))
					because.push(feature);
			}
			result[browser] = { version, because };
		}
		entries[name] = result;
	}
	return entries;
}

const show = (version) => (version === null ? "unsupported" : version);
const labels = (because) =>
	[...new Set(because.map(({ label }) => label))].join(", ");

/** The features behind a minimum, linked to MDN, with where each is used. */
function describe(because, withPlace) {
	const seen = new Map();
	for (const { label, url, at } of because)
		if (!seen.has(label))
			seen.set(
				label,
				(url ? `[${label}](${url})` : label) +
					(withPlace ? ` (\`${at}\`)` : ""),
			);
	return [...seen.values()].join(", ");
}

function report(base, head, baseLabel, baseDescription) {
	// By what moved and why, as one change in core often moves many entries.
	const changes = new Map();
	const change = (text, name) => changes.set(text, [...(changes.get(text) ?? []), `\`${name}\``]);
	const rows = [
		`| Entry | ${Object.values(BROWSERS).join(" | ")} |`,
		`| :-- |${" --: |".repeat(Object.keys(BROWSERS).length)}`,
	];
	const reasons = [...rows];
	for (const [name, result] of Object.entries(head)) {
		const cells = [];
		// What moved, by cause, as one feature often moves several browsers.
		const moved = new Map();
		for (const [browser, title] of Object.entries(BROWSERS)) {
			const { version, because } = result[browser];
			const before = base[name]?.[browser];
			if (!before || compare(before.version, version) === 0) {
				cells.push(show(version));
				continue;
			}
			const raised = compare(version, before.version) > 0;
			cells.push(
				`${show(before.version)} → **${show(version)}** ${raised ? "🔺" : "🟢"}`,
			);
			const cause = raised
				? `now needs ${describe(because, true)}`
				: `no longer needs ${describe(before.because)}`;
			moved.set(cause, [
				...(moved.get(cause) ?? []),
				`${title} ${show(before.version)} → ${show(version)}`,
			]);
		}
		for (const [cause, browsers] of moved)
			change(`${browsers.join(", ")}: ${cause}`, name);
		const isNew = base[name] ? "" : " 🆕";
		if (isNew) change("New entry point", name);
		rows.push(`| \`${name}\`${isNew} | ${cells.join(" | ")} |`);
		reasons.push(
			`| \`${name}\` | ${Object.keys(BROWSERS)
				// A bare pipe, as in `||=`, would end the table cell.
				.map((browser) =>
					labels(result[browser].because).replaceAll("|", "\\|"),
				)
				.join(" | ")} |`,
		);
	}
	for (const name of Object.keys(base)) {
		if (name in head) continue;
		rows.push(`| ~~\`${name}\`~~ | removed | | |`);
		change("Removed", name);
	}

	const list = [...changes].map(([text, names]) => `- ${text}\n  - ${names.join(", ")}`);

	return `<!-- browser-support-report -->
## 🌐 Browser support

The oldest browser each entry point runs in, from the syntax and APIs in its \`dist\`. Compared with ${baseDescription}, \`${baseLabel}\`.

${list.length ? `**Changes**\n\n${list.join("\n")}` : "No changes."}

${rows.join("\n")}

<details>
<summary>What sets each minimum</summary>

${reasons.join("\n")}

</details>`;
}

const [command, ...args] = process.argv.slice(2);

if (command === "measure") {
	const [repo, out] = args;
	const entries = measure(resolve(repo));
	if (out) writeFileSync(out, JSON.stringify(entries, null, 2));
	else
		for (const [name, result] of Object.entries(entries))
			console.log(
				name.padEnd(48),
				Object.entries(BROWSERS)
					.map(([browser, title]) =>
						`${title} ${show(result[browser].version)}`.padEnd(14),
					)
					.join(""),
			);
} else if (command === "compare") {
	const [basePath, headPath, baseLabel, baseDescription] = args;
	const [base, head] = [basePath, headPath].map((path) =>
		JSON.parse(readFileSync(path, "utf8")),
	);
	console.log(report(base, head, baseLabel, baseDescription));
} else {
	console.error(
		"Usage: browser-support.mjs measure <repo> [out.json] | compare <base.json> <head.json> <label> <description>",
	);
	process.exit(1);
}
