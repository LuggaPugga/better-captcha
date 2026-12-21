import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { resolveTheme } from "../../utils/theme";
import { createWidgetId } from "../../utils/widget-id";
import type { PrivateCaptcha, RenderParameters } from "./types";

declare global {
	interface Window {
		privateCaptcha: PrivateCaptcha.PrivateCaptcha;
		[key: string]: unknown;
	}
}

export type PrivateCaptchaHandle = CaptchaHandle & {
	solution: () => string;
	updateStyles: () => void;
};

export class PrivateCaptchaProvider extends Provider<Omit<RenderParameters, "sitekey">, PrivateCaptchaHandle> {
	private widgetMap = new Map<
		string,
		{ widget: PrivateCaptcha.CaptchaWidget; element: HTMLElement; callbackNames: string[] }
	>();

	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://cdn.privatecaptcha.com/widget/js/privatecaptcha.js?render=explicit",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true });
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "sitekey">, callbacks?: CaptchaCallbacks) {
		const { onInit, onError, onStart, onFinish, ...widgetOptions } = resolveTheme(options);
		element.id ||= createWidgetId("private-captcha");
		const widgetId = element.id;

		// The widget only takes callbacks as names of global functions.
		const callbackNames: string[] = [];
		const nativeCallbacks = {
			init: onInit ?? (() => callbacks?.onReady?.()),
			errored: onError ?? (() => callbacks?.onError?.("Private Captcha error")),
			started: onStart,
			finished: onFinish ?? (() => callbacks?.onSolve?.(this.getResponse(widgetId))),
		};
		for (const [event, callback] of Object.entries(nativeCallbacks)) {
			if (!callback) continue;
			const name = `pc_${widgetId}_${event}`;
			window[name] = callback;
			element.setAttribute(`data-${event}-callback`, name);
			callbackNames.push(name);
		}

		const widget = window.privateCaptcha.render(element, { sitekey: this.identifier, ...widgetOptions });
		if (!widget) {
			for (const name of callbackNames) delete window[name];
			return undefined;
		}

		this.widgetMap.set(widgetId, { widget, element, callbackNames });
		return widgetId;
	}

	reset(widgetId: string) {
		this.widgetMap.get(widgetId)?.widget.reset({ sitekey: this.identifier });
	}

	async execute(widgetId: string) {
		await this.widgetMap.get(widgetId)?.widget.execute();
	}

	destroy(widgetId: string) {
		const entry = this.widgetMap.get(widgetId);
		if (!entry) return;

		entry.element.remove();
		for (const name of entry.callbackNames) delete window[name];
		this.widgetMap.delete(widgetId);
	}

	getResponse(widgetId: string): string {
		return this.widgetMap.get(widgetId)?.widget.solution() ?? "";
	}

	getHandle(widgetId: string): PrivateCaptchaHandle {
		return {
			...this.getCommonHandle(widgetId),
			solution: () => this.getResponse(widgetId),
			updateStyles: () => this.widgetMap.get(widgetId)?.widget.updateStyles(),
		};
	}
}
