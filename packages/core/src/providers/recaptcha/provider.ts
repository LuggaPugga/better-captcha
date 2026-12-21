import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { generateCallbackName } from "../../utils/load-script";
import { resolveTheme } from "../../utils/theme";
import type { ReCaptcha, RenderParameters } from "./types";

declare global {
	interface Window {
		grecaptcha: ReCaptcha.ReCaptcha;
	}
}

const RECAPTCHA_ONLOAD_CALLBACK = generateCallbackName("recaptchaOnload");

export type ReCaptchaHandle = CaptchaHandle;

export class ReCaptchaProvider extends Provider<Omit<RenderParameters, "sitekey">, ReCaptchaHandle> {
	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://www.google.com/recaptcha/api.js?render=explicit",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true, callbackName: RECAPTCHA_ONLOAD_CALLBACK });
	}

	async render(element: HTMLElement, options?: Omit<RenderParameters, "sitekey">, callbacks?: CaptchaCallbacks) {
		const renderOptions: RenderParameters = { sitekey: this.identifier, ...resolveTheme(options) };
		renderOptions.callback ??= (response) => callbacks?.onSolve?.(response);
		renderOptions["error-callback"] ??= () => callbacks?.onError?.("reCAPTCHA error");

		return new Promise<number>((resolve) => {
			window.grecaptcha.ready(() => {
				const widgetId = window.grecaptcha.render(element, renderOptions);
				queueMicrotask(() => callbacks?.onReady?.());
				resolve(widgetId);
			});
		});
	}

	reset(widgetId: number) {
		window.grecaptcha.reset(widgetId);
	}

	async execute(widgetId: number) {
		await window.grecaptcha.execute(widgetId);
	}

	destroy(widgetId: number) {
		const element = document.getElementById(`better-captcha-${widgetId}`);
		if (element) {
			window.grecaptcha.reset(widgetId);
			element.innerHTML = "";
		}
	}

	getResponse(widgetId: number): string {
		return window.grecaptcha.getResponse(widgetId);
	}
}
