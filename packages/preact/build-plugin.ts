import { PROVIDER_REGISTRY } from "@better-captcha/core";
import {
	type FrameworkConfig,
	generateProviderModule,
	generateProviderModuleDts,
	type ProviderModuleConfig,
	providerComponentsPlugin,
} from "@better-captcha/core/utils/build-plugin-utils";

const preactConfig: FrameworkConfig & ProviderModuleConfig = {
	baseImport: `import { createCaptchaComponent } from "../../base-captcha.js";`,
	componentCreation: (providerClassName: string) => `createCaptchaComponent(${providerClassName})`,
	componentType: "FunctionComponent",
	componentTypeImports: '{ Ref, FunctionComponent } from "preact"',
	propsStructure: "single-with-ref",
	refType: "{ ref?: Ref<{handle}> }",
};

export default providerComponentsPlugin(PROVIDER_REGISTRY, (provider) => ({
	js: generateProviderModule(provider, preactConfig),
	dts: generateProviderModuleDts(provider, preactConfig),
}));
