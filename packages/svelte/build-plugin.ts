/// <reference types="node" />
import fs from "node:fs";
import { PROVIDER_REGISTRY, type ProviderMetadata } from "@better-captcha/core";
import { type AssetEmitter, providerComponentsPlugin } from "@better-captcha/core/utils/build-plugin-utils";

function generateProviderComponent(meta: ProviderMetadata): string {
	const {
		name,
		providerClassName,
		handleType,
		renderParamsType,
		renderParamsOmit,
		solvePayloadType,
		identifierProp = "sitekey",
	} = meta;
	const solveType = solvePayloadType ?? "string";

	return `<script lang="ts">
	import BaseCaptcha from "../../base-captcha.svelte";
	import { ${providerClassName} } from "@better-captcha/core/providers/${name}";
	import type { ${handleType}, ${renderParamsType} } from "@better-captcha/core/providers/${name}";
	import type { CaptchaState, ScriptOptions } from "@better-captcha/core";

	interface Props {
		${identifierProp}: string;
		options?: Omit<${renderParamsType}, ${renderParamsOmit}>;
		scriptOptions?: ScriptOptions;
		class?: string;
		style?: string;
		autoRender?: boolean;
		onready?: (handle: ${handleType}) => void;
		onerror?: (error: Error) => void;
		onSolve?: (token: ${solveType}) => void;
	}

	let { ${identifierProp}, ...rest }: Props = $props();
	let captcha = $state();

	export const execute = () => captcha?.execute() ?? Promise.resolve();
	export const reset = () => captcha?.reset();
	export const destroy = () => captcha?.destroy();
	export const getResponse = () => captcha?.getResponse();
	export const getComponentState = (): CaptchaState =>
		captcha?.getComponentState() ?? { loading: false, error: null, ready: false };
	export const render = () => captcha?.render() ?? Promise.resolve();
</script>

<BaseCaptcha bind:this={captcha} providerClass={${providerClassName}} value={${identifierProp}} {...rest} />
`;
}

function generateProviderIndexJs(meta: ProviderMetadata): string {
	const { componentName } = meta;
	return `export { default, default as ${componentName} } from "./${componentName}.svelte";\n`;
}

function generateProviderDts(meta: ProviderMetadata): string {
	const {
		name,
		componentName,
		handleType,
		renderParamsType,
		renderParamsOmit,
		extraTypes,
		solvePayloadType,
		identifierProp = "sitekey",
	} = meta;

	const extraTypeImports = extraTypes.length > 0 ? `,\n\t${extraTypes.join(",\n\t")}` : "";
	const extraTypeExports = extraTypes.length > 0 ? `, ${extraTypes.join(", ")}` : "";
	const solveType = solvePayloadType ?? "string";
	const optionsType = `Omit<${renderParamsType}, ${renderParamsOmit}>`;
	const basePropsType = `CaptchaProps<${optionsType}, ${solveType}, ${handleType}>`;
	const propsType = `Omit<${basePropsType}, "sitekey" | "endpoint"> & { ${identifierProp}: string }`;

	return `import type { SvelteComponent } from "svelte";
import type { CaptchaProps, CaptchaComponentMethods } from "../../index.js";
import type { CaptchaState } from "@better-captcha/core";
import type { ${handleType}, ${renderParamsType}${extraTypeImports} } from "@better-captcha/core/providers/${name}";

type ${componentName}Props = ${propsType};

declare class ${componentName} extends SvelteComponent<${componentName}Props> implements CaptchaComponentMethods<${handleType}> {
	execute(): Promise<void>;
	reset(): void;
	destroy(): void;
	getResponse(): ReturnType<${handleType}["getResponse"]> | undefined;
	getComponentState(): CaptchaState;
	render(): Promise<void>;
}

export default ${componentName};
export type { ${handleType}, ${renderParamsType}${extraTypeExports} };
`;
}

export const providerComponents = providerComponentsPlugin(PROVIDER_REGISTRY, (provider) => ({
	js: generateProviderIndexJs(provider),
	dts: generateProviderDts(provider),
}));

/** Ships `.svelte` files uncompiled, so the consumer's Svelte version compiles them. */
export const svelteSources = {
	name: "better-captcha-svelte-sources",
	resolveId(id: string) {
		return id.endsWith(".svelte") ? { id, external: true } : null;
	},
	generateBundle(this: AssetEmitter) {
		for (const name of ["base-captcha.svelte", "better-captcha.svelte"]) {
			for (const fileName of [name, `${name}.d.ts`]) {
				const source = fs.readFileSync(new URL(`./src/${fileName}`, import.meta.url), "utf-8");
				this.emitFile({ type: "asset", fileName, source });
			}
		}
		for (const provider of PROVIDER_REGISTRY) {
			this.emitFile({
				type: "asset",
				fileName: `provider/${provider.name}/${provider.componentName}.svelte`,
				source: generateProviderComponent(provider),
			});
		}
	},
};
