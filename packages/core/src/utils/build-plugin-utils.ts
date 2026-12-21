import type { ProviderMetadata } from "../registry.js";

export interface ProviderModuleConfig {
	baseImport: string;
	componentCreation: (providerClassName: string) => string;
	useClientDirective?: boolean;
}

export interface FrameworkConfig {
	componentType: string;
	componentTypeImports?: string;
	propsStructure?: "single-with-ref" | "two-params";
	refType?: string;
}

export interface GeneratedFiles {
	js: string;
	dts: string;
}

export interface AssetEmitter {
	emitFile(asset: { type: "asset"; fileName: string; source: string }): unknown;
}

function lines(...values: Array<string | false | undefined>): string {
	return `${values.filter(Boolean).join("\n")}\n`;
}

export function generateProviderModule(meta: ProviderMetadata, config: ProviderModuleConfig): string {
	const { componentName, providerClassName, name } = meta;
	return lines(
		config.useClientDirective && '"use client";',
		config.baseImport,
		`import { ${providerClassName} } from "@better-captcha/core/providers/${name}";`,
		`export const ${componentName} = ${config.componentCreation(providerClassName)};`,
	);
}

export function generateProviderModuleDts(meta: ProviderMetadata, config: FrameworkConfig): string {
	const {
		name,
		componentName,
		handleType,
		renderParamsType,
		renderParamsOmit,
		extraTypes,
		solvePayloadType = "string",
		identifierProp = "sitekey",
	} = meta;
	const imports = [handleType, renderParamsType, ...extraTypes].join(", ");
	const optionsType = `Omit<${renderParamsType}, ${renderParamsOmit}>`;
	const basePropsType =
		config.propsStructure === "two-params"
			? `CaptchaProps<${optionsType}, ${handleType}, ${solvePayloadType}>`
			: `CaptchaProps<${optionsType}, ${solvePayloadType}>`;
	const requiredIdentifier = `{ ${identifierProp}: string }`;
	const propsType = `Omit<${basePropsType}, "sitekey" | "endpoint"> & ${requiredIdentifier}`;
	const refType =
		config.propsStructure === "single-with-ref"
			? ` & ${(config.refType ?? "RefAttributes<{handle}>").replace("{handle}", handleType)}`
			: "";

	return lines(
		config.componentTypeImports && `import type ${config.componentTypeImports};`,
		'import type { CaptchaProps } from "../../index.d.ts";',
		`import type { ${imports} } from "@better-captcha/core/providers/${name}";`,
		`export type ${componentName}Props = ${propsType};`,
		`export declare const ${componentName}: ${config.componentType}<${componentName}Props${refType}>;`,
		`export type { ${imports} };`,
	);
}

export function generateAggregateIndexFile(
	providers: readonly ProviderMetadata[],
	fileExtension = ".js",
): GeneratedFiles {
	const js = lines(
		...providers.map(
			({ name, componentName }) => `export { ${componentName} } from "./${name}/index${fileExtension}";`,
		),
	);
	const dts = lines(
		...providers.flatMap(({ name, componentName, handleType, renderParamsType, extraTypes }) => {
			const module = `./${name}/index${fileExtension}`;
			return [
				`export { ${componentName} } from "${module}";`,
				`export type { ${handleType} } from "${module}";`,
				`export type { ${renderParamsType} as ${componentName}${renderParamsType} } from "${module}";`,
				...extraTypes.map((type) => `export type { ${type} as ${componentName}${type} } from "${module}";`),
			];
		}),
	);

	return { js, dts };
}

/** Rollup-compatible plugin emitting `provider/<name>/index.{js,d.ts}` plus the aggregate `provider/index`. */
export function providerComponentsPlugin(
	providers: readonly ProviderMetadata[],
	generate: (provider: ProviderMetadata) => GeneratedFiles,
) {
	return {
		name: "better-captcha-generate-components",
		generateBundle(this: AssetEmitter) {
			const emit = (path: string, { js, dts }: GeneratedFiles) => {
				this.emitFile({ type: "asset", fileName: `${path}/index.js`, source: js });
				this.emitFile({ type: "asset", fileName: `${path}/index.d.ts`, source: dts });
			};
			for (const provider of providers) emit(`provider/${provider.name}`, generate(provider));
			emit("provider", generateAggregateIndexFile(providers));
		},
	};
}
