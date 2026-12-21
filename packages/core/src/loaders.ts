import type { RuntimeProviderClass } from "./provider";

/** Kept apart from the registry so that loading a provider does not pull in its build-time metadata. */
export const PROVIDER_LOADERS = {
	altcha: async () => (await import("./providers/altcha")).AltchaProvider,
	"cap-widget": async () => (await import("./providers/cap-widget")).CapWidgetProvider,
	"captcha-fox": async () => (await import("./providers/captcha-fox")).CaptchaFoxProvider,
	fcaptcha: async () => (await import("./providers/fcaptcha")).FCaptchaProvider,
	"friendly-captcha": async () => (await import("./providers/friendly-captcha")).FriendlyCaptchaProvider,
	hcaptcha: async () => (await import("./providers/hcaptcha")).HCaptchaProvider,
	"private-captcha": async () => (await import("./providers/private-captcha")).PrivateCaptchaProvider,
	prosopo: async () => (await import("./providers/prosopo")).ProsopoProvider,
	recaptcha: async () => (await import("./providers/recaptcha")).ReCaptchaProvider,
	"recaptcha-v3": async () => (await import("./providers/recaptcha-v3")).ReCaptchaV3Provider,
	turnstile: async () => (await import("./providers/turnstile")).TurnstileProvider,
	geetest: async () => (await import("./providers/geetest")).GeetestProvider,
	"t-sec": async () => (await import("./providers/t-sec")).TSecProvider,
} satisfies Record<string, () => Promise<RuntimeProviderClass>>;

export type ProviderName = keyof typeof PROVIDER_LOADERS;

export function getAllProviderNames(): ProviderName[] {
	return Object.keys(PROVIDER_LOADERS) as ProviderName[];
}

export function isProviderName(name: string): name is ProviderName {
	return Object.keys(PROVIDER_LOADERS).includes(name);
}

export async function loadProviderClass(name: ProviderName): Promise<RuntimeProviderClass> {
	if (!isProviderName(name)) throw new Error(`Provider "${name}" is not registered.`);
	return PROVIDER_LOADERS[name]();
}
