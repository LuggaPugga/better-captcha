import { PROVIDER_REGISTRY, type ProviderMetadata } from "@better-captcha/core";
import {
	type FrameworkConfig,
	generateProviderModuleDts,
	providerComponentsPlugin,
} from "@better-captcha/core/utils/build-plugin-utils";

const reactDtsConfig: FrameworkConfig = {
	componentType: "ForwardRefExoticComponent",
	componentTypeImports: '{ ForwardRefExoticComponent, RefAttributes } from "react"',
	propsStructure: "single-with-ref",
};

function generateProviderModule(provider: ProviderMetadata) {
	return `"use client";
import { ${provider.providerClassName} } from "@better-captcha/core/providers/${provider.name}";
import { createElement, forwardRef } from "react";
import { BaseCaptcha } from "../../base-captcha.js";

export const ${provider.componentName} = forwardRef(function ${provider.componentName}(props, ref) {
\treturn createElement(BaseCaptcha, { ...props, ref, ProviderClass: ${provider.providerClassName} });
});
`;
}

export default providerComponentsPlugin(PROVIDER_REGISTRY, (provider) => ({
	js: generateProviderModule(provider),
	dts: generateProviderModuleDts(provider, reactDtsConfig),
}));
