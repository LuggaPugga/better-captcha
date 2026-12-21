import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { resolveTheme } from "../../utils/theme";
import type { RenderParameters, WidgetApi } from "./types";

declare global {
	interface Window {
		captchafox?: WidgetApi;
	}
}

export type CaptchaFoxHandle = CaptchaHandle;

export class CaptchaFoxProvider extends Provider<Omit<RenderParameters, "element" | "sitekey">, CaptchaFoxHandle> {
	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://cdn.captchafox.com/api.js",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ type: "module", async: true, defer: true });
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "element" | "sitekey">, callbacks?: CaptchaCallbacks) {
		const renderOptions: RenderParameters = { sitekey: this.identifier, ...resolveTheme(options) };
		renderOptions.onVerify ??= (token) => callbacks?.onSolve?.(token);
		renderOptions.onError ??= (error) => callbacks?.onError?.(error || "Unknown error");
		queueMicrotask(() => callbacks?.onReady?.());

		return window.captchafox?.render(element, renderOptions);
	}

	reset(widgetId: string) {
		window.captchafox?.reset(widgetId);
	}

	async execute(widgetId: string) {
		window.captchafox?.execute(widgetId);
	}

	destroy(widgetId: string) {
		window.captchafox?.remove(widgetId);
	}

	getResponse(widgetId: string): string {
		return window.captchafox?.getResponse(widgetId) ?? "";
	}
}
