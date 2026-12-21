import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { resolveTheme } from "../../utils/theme";
import { createWidgetId } from "../../utils/widget-id";
import type { RenderParameters, WidgetApi } from "./types";

declare global {
	interface Window {
		procaptcha?: WidgetApi;
	}
}

export type ProsopoHandle = CaptchaHandle;

/** Prosopo accepts callbacks as functions or as names of global functions. */
function invokeCallback(callback: unknown, output: string) {
	const fn = typeof callback === "string" ? (globalThis as Record<string, unknown>)[callback] : callback;
	if (typeof fn === "function") fn(output);
}

export class ProsopoProvider extends Provider<Omit<RenderParameters, "siteKey">, ProsopoHandle> {
	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://js.prosopo.io/js/procaptcha.bundle.js",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init(): Promise<void> {
		await this.loadProviderScript({ type: "module", async: true, defer: true });
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "siteKey">, callbacks?: CaptchaCallbacks): string {
		const resolved = resolveTheme(options);
		const renderOptions: RenderParameters = {
			siteKey: this.identifier,
			...resolved,
			callback: (output: string) => {
				invokeCallback(resolved.callback, output);
				callbacks?.onSolve?.(output);
			},
			"error-callback": (output: string) => {
				invokeCallback(resolved["error-callback"], output);
				callbacks?.onError?.(output);
			},
		};
		queueMicrotask(() => callbacks?.onReady?.());

		window.procaptcha?.render(element, renderOptions);

		return createWidgetId("prosopo-widget");
	}

	reset(_widgetId: string): void {
		if (window.procaptcha?.ready) {
			window.procaptcha.reset();
		}
	}

	async execute(_widgetId: string): Promise<void> {
		if (window.procaptcha?.ready) {
			window.procaptcha.execute();
		}
	}

	destroy(_widgetId: string): void {
		if (window.procaptcha?.ready) {
			window.procaptcha.reset();
		}
	}

	getResponse(_widgetId: string): string {
		const responseInput = document.querySelector('input[name="procaptcha-response"]') as HTMLInputElement;
		return responseInput?.value ?? "";
	}
}
