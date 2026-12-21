import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { resolveTheme } from "../../utils/theme";
import type { RenderParameters, WidgetApi } from "./types";

declare global {
	interface Window {
		procaptcha: WidgetApi;
	}
}

export type ProsopoHandle = CaptchaHandle;

/** Prosopo accepts callbacks as functions or as names of global functions. */
function invokeCallback(callback: unknown, output: string) {
	const fn = typeof callback === "string" ? (globalThis as Record<string, unknown>)[callback] : callback;
	if (typeof fn === "function") fn(output);
}

export class ProsopoProvider extends Provider<Omit<RenderParameters, "siteKey">, ProsopoHandle> {
	private elements = new Map<string, HTMLElement>();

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

	async render(
		element: HTMLElement,
		options?: Omit<RenderParameters, "siteKey">,
		callbacks?: CaptchaCallbacks,
	): Promise<string> {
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

		const widgetId = await window.procaptcha.render(element, renderOptions);
		this.elements.set(widgetId, element);
		queueMicrotask(() => callbacks?.onReady?.());
		return widgetId;
	}

	/** Prosopo adds the input to the surrounding form, or to the element when there is none. */
	private getResponseInput(widgetId: string) {
		const element = this.elements.get(widgetId);
		const container = element?.closest("form") ?? element;
		return container?.querySelector<HTMLInputElement>('input[name="procaptcha-response"]');
	}

	reset(widgetId: string): void {
		this.getResponseInput(widgetId)?.remove();
		void window.procaptcha.reset(widgetId);
	}

	async execute(widgetId: string): Promise<void> {
		window.procaptcha.execute(widgetId);
	}

	destroy(widgetId: string): void {
		this.getResponseInput(widgetId)?.remove();
		window.procaptcha.remove(widgetId);
		this.elements.delete(widgetId);
	}

	getResponse(widgetId: string): string {
		return this.getResponseInput(widgetId)?.value ?? "";
	}
}
