import { PROVIDER_REGISTRY, type ProviderMetadata } from "@better-captcha/core";
import {
	type AssetEmitter,
	type FrameworkConfig,
	generateAggregateIndexFile,
	generateProviderModuleDts,
} from "@better-captcha/core/utils/build-plugin-utils";

const qwikConfig: FrameworkConfig = {
	componentType: "Component",
	componentTypeImports: '{ Component } from "@builder.io/qwik"',
	propsStructure: "two-params",
};

function genProviderModule(meta: ProviderMetadata): string {
	return `import { $ } from "@builder.io/qwik";
import { createCaptchaComponent } from "../../base-captcha.qwik.mjs";
import { ${meta.providerClassName} } from "@better-captcha/core/providers/${meta.name}";

export const ${meta.componentName} = createCaptchaComponent(
	$((identifier, scriptOptions) => new ${meta.providerClassName}(identifier, scriptOptions)),
);
`;
}

function genProviderModuleCjs(meta: ProviderMetadata): string {
	return `const { $ } = require("@builder.io/qwik");
const { createCaptchaComponent } = require("../../base-captcha.qwik.cjs");
const { ${meta.providerClassName} } = require("@better-captcha/core/providers/${meta.name}");
exports.${meta.componentName} = createCaptchaComponent($((identifier, scriptOptions) => new ${meta.providerClassName}(identifier, scriptOptions)));
`;
}

function genProviderAggregateModuleCjs(): string {
	return `${PROVIDER_REGISTRY.map(
		({ name, componentName }) =>
			`const { ${componentName} } = require("./${name}/index.qwik.cjs");\nexports.${componentName} = ${componentName};`
	).join("\n")}\n`;
}

export const providerComponents = {
	name: "better-captcha-generate-components",
	enforce: "post" as const,
	generateBundle(this: AssetEmitter) {
		const emit = (fileName: string, source: string) => this.emitFile({ type: "asset", fileName, source });

		for (const provider of PROVIDER_REGISTRY) {
			const directory = `provider/${provider.name}`;
			emit(`${directory}/index.qwik.mjs`, genProviderModule(provider));
			emit(`${directory}/index.qwik.cjs`, genProviderModuleCjs(provider));
			emit(`${directory}/index.d.ts`, generateProviderModuleDts(provider, qwikConfig));
		}

		const aggregate = generateAggregateIndexFile(PROVIDER_REGISTRY, ".qwik.mjs");
		emit("provider/index.qwik.mjs", aggregate.js);
		emit("provider/index.qwik.cjs", genProviderAggregateModuleCjs());
		emit("provider/index.d.ts", generateAggregateIndexFile(PROVIDER_REGISTRY).dts);
	},
};
