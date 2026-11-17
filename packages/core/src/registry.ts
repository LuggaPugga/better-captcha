import { loadProviderClass } from "./loaders";
import type { RuntimeProviderClass } from "./provider";

export interface ProviderMetadata {
	name: string;
	componentName: string;
	providerClassName: string;
	handleType: string;
	renderParamsType: string;
	renderParamsOmit: string;
	extraTypes: readonly string[];
	solvePayloadType?: string;
	/** The prop name to use for the identifier (default: "sitekey") */
	identifierProp?: "sitekey" | "endpoint";
	loadProviderClass: () => Promise<RuntimeProviderClass>;
}

export const PROVIDER_REGISTRY = [
	{
		name: "altcha",
		componentName: "Altcha",
		providerClassName: "AltchaProvider",
		handleType: "AltchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"element"',
		extraTypes: [],
		identifierProp: "endpoint",
		loadProviderClass: () => loadProviderClass("altcha"),
	},
	{
		name: "cap-widget",
		componentName: "CapWidget",
		providerClassName: "CapWidgetProvider",
		handleType: "CapWidgetHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"element"',
		extraTypes: [],
		identifierProp: "endpoint",
		loadProviderClass: () => loadProviderClass("cap-widget"),
	},
	{
		name: "captcha-fox",
		componentName: "CaptchaFox",
		providerClassName: "CaptchaFoxProvider",
		handleType: "CaptchaFoxHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"element" | "sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("captcha-fox"),
	},
	{
		name: "fcaptcha",
		componentName: "FCaptcha",
		providerClassName: "FCaptchaProvider",
		handleType: "FCaptchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: "never",
		extraTypes: [],
		loadProviderClass: async () => (await import("./providers/fcaptcha")).FCaptchaProvider,
	},
	{
		name: "friendly-captcha",
		componentName: "FriendlyCaptcha",
		providerClassName: "FriendlyCaptchaProvider",
		handleType: "FriendlyCaptchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"element" | "sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("friendly-captcha"),
	},
	{
		name: "hcaptcha",
		componentName: "HCaptcha",
		providerClassName: "HCaptchaProvider",
		handleType: "HCaptchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("hcaptcha"),
	},
	{
		name: "private-captcha",
		componentName: "PrivateCaptcha",
		providerClassName: "PrivateCaptchaProvider",
		handleType: "PrivateCaptchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("private-captcha"),
	},
	{
		name: "prosopo",
		componentName: "Prosopo",
		providerClassName: "ProsopoProvider",
		handleType: "ProsopoHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"siteKey"',
		extraTypes: ["CallbackFunction", "CaptchaType", "Theme", "WidgetApi"],
		loadProviderClass: () => loadProviderClass("prosopo"),
	},
	{
		name: "recaptcha",
		componentName: "ReCaptcha",
		providerClassName: "ReCaptchaProvider",
		handleType: "ReCaptchaHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("recaptcha"),
	},
	{
		name: "recaptcha-v3",
		componentName: "ReCaptchaV3",
		providerClassName: "ReCaptchaV3Provider",
		handleType: "ReCaptchaV3Handle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"element" | "sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("recaptcha-v3"),
	},
	{
		name: "turnstile",
		componentName: "Turnstile",
		providerClassName: "TurnstileProvider",
		handleType: "TurnstileHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("turnstile"),
	},
	{
		name: "geetest",
		componentName: "Geetest",
		providerClassName: "GeetestProvider",
		handleType: "GeetestHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"captchaId"',
		extraTypes: ["GeetestSolveResponse"],
		solvePayloadType: "GeetestSolveResponse",
		loadProviderClass: () => loadProviderClass("geetest"),
	},
	{
		name: "t-sec",
		componentName: "TSec",
		providerClassName: "TSecProvider",
		handleType: "TSecHandle",
		renderParamsType: "RenderParameters",
		renderParamsOmit: '"sitekey"',
		extraTypes: [],
		loadProviderClass: () => loadProviderClass("t-sec"),
	},
] as const satisfies readonly ProviderMetadata[];

export { getAllProviderNames, isProviderName, loadProviderClass, type ProviderName } from "./loaders";

export type { AltchaHandle } from "./providers/altcha";
export type { CapWidgetHandle } from "./providers/cap-widget";
export type { CaptchaFoxHandle } from "./providers/captcha-fox";
export type { FCaptchaHandle } from "./providers/fcaptcha";
export type { FriendlyCaptchaHandle } from "./providers/friendly-captcha";
export type { GeetestHandle } from "./providers/geetest";
export type { HCaptchaHandle } from "./providers/hcaptcha";
export type { PrivateCaptchaHandle } from "./providers/private-captcha";
export type { ProsopoHandle } from "./providers/prosopo";
export type { ReCaptchaHandle } from "./providers/recaptcha";
export type { ReCaptchaV3Handle } from "./providers/recaptcha-v3";
export type { TSecHandle } from "./providers/t-sec";
export type { TurnstileHandle } from "./providers/turnstile";

export function getProviderMetadata(name: string): ProviderMetadata | undefined {
	return PROVIDER_REGISTRY.find((provider) => provider.name === name);
}
