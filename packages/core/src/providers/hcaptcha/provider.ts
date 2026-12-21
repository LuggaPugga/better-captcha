import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { generateCallbackName } from "../../utils/load-script";
import { resolveTheme } from "../../utils/theme";
import type { HCaptcha, RenderParameters } from "./types";

declare global {
	interface Window {
		hcaptcha: HCaptcha.HCaptcha;
	}
}

const HCAPTCHA_ONLOAD_CALLBACK = generateCallbackName("hcaptchaOnload");

export type HCaptchaHandle = CaptchaHandle;

export class HCaptchaProvider extends Provider<Omit<RenderParameters, "sitekey">, HCaptchaHandle> {
	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true, callbackName: HCAPTCHA_ONLOAD_CALLBACK });
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "sitekey">, callbacks?: CaptchaCallbacks) {
		const renderOptions: RenderParameters = { sitekey: this.identifier, ...resolveTheme(options) };
		renderOptions.callback ??= (token) => callbacks?.onSolve?.(token);
		renderOptions["error-callback"] ??= (error) => callbacks?.onError?.(error || "Unknown error");
		queueMicrotask(() => callbacks?.onReady?.());

		return window.hcaptcha.render(element, renderOptions);
	}

	reset(widgetId: string) {
		window.hcaptcha.reset(widgetId);
	}

	async execute(widgetId: string) {
		window.hcaptcha.execute(widgetId);
	}

	destroy(widgetId: string) {
		window.hcaptcha.remove(widgetId);
	}

	getResponse(widgetId: string): string {
		return window.hcaptcha.getResponse(widgetId);
	}
}
