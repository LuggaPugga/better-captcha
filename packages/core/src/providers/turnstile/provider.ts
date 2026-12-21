import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { generateCallbackName } from "../../utils/load-script";
import type { RenderParameters, Turnstile } from "./types";

declare global {
	interface Window {
		turnstile: Turnstile.Turnstile;
	}
}

const TURNSTILE_ONLOAD_CALLBACK = generateCallbackName("turnstileOnload");

export type TurnstileHandle = CaptchaHandle & {
	isExpired: () => boolean;
};

export class TurnstileProvider extends Provider<Omit<RenderParameters, "sitekey">, TurnstileHandle> {
	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://challenges.cloudflare.com/turnstile/v0/api.js",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true, callbackName: TURNSTILE_ONLOAD_CALLBACK });
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "sitekey">, callbacks?: CaptchaCallbacks) {
		const renderOptions: RenderParameters = { sitekey: this.identifier, ...options };
		renderOptions.callback ??= (token) => callbacks?.onSolve?.(token);
		renderOptions["error-callback"] ??= (error) => callbacks?.onError?.(error);
		queueMicrotask(() => callbacks?.onReady?.());

		return window.turnstile.render(element, renderOptions) ?? undefined;
	}

	reset(widgetId: string) {
		window.turnstile.reset(widgetId);
	}

	async execute(widgetId: string) {
		window.turnstile.execute(widgetId);
	}

	destroy(widgetId: string) {
		window.turnstile.remove(widgetId);
	}

	getResponse(widgetId: string): string {
		return window.turnstile.getResponse(widgetId) ?? "";
	}

	getHandle(widgetId: string): TurnstileHandle {
		return {
			...this.getCommonHandle(widgetId),
			isExpired: () => window.turnstile.isExpired(widgetId),
		};
	}
}
