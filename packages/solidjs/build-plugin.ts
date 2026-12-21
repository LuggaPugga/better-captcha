import { PROVIDER_REGISTRY } from "@better-captcha/core";
import {
	type FrameworkConfig,
	generateProviderModule,
	generateProviderModuleDts,
	type ProviderModuleConfig,
	providerComponentsPlugin,
} from "@better-captcha/core/utils/build-plugin-utils";
import { transformAsync } from "@solidjs/compiler";

const solidjsConfig: FrameworkConfig & ProviderModuleConfig = {
	baseImport: `import { createCaptchaComponent } from "../../base-captcha.js";`,
	componentCreation: (providerClassName: string) => `createCaptchaComponent(${providerClassName})`,
	componentType: "Component",
	componentTypeImports: '{ Component } from "solid-js"',
	propsStructure: "two-params",
};

export const providerComponents = providerComponentsPlugin(PROVIDER_REGISTRY, (provider) => ({
	js: generateProviderModule(provider, solidjsConfig),
	dts: generateProviderModuleDts(provider, solidjsConfig),
}));

export const solidCompiler = {
	name: "better-captcha-solid-compiler",
	transform: {
		order: "pre" as const,
		filter: { id: /\.[jt]sx$/ },
		async handler(code: string, id: string) {
			const result = await transformAsync(code, { generate: "dom", hydratable: false, filename: id, sourceMap: true });
			// The Solid compiler only lowers JSX; leave TypeScript stripping to rolldown.
			return {
				code: result.code,
				map: result.map,
				moduleType: id.endsWith(".tsx") ? ("ts" as const) : ("js" as const),
			};
		},
	},
};
