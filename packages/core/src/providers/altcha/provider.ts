import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { createWidgetId } from "../../utils/widget-id";
import type { AltchaStateChangeEvent, AltchaVerifiedEvent, AltchaWidget, RenderParameters } from "./types";

const EVENT_OPTIONS = new Set(["onstatechange", "onverified", "onload", "onerror"]);

export type AltchaHandle = CaptchaHandle;

export class AltchaProvider extends Provider<Omit<RenderParameters, "element">, AltchaHandle> {
	private widgetMap = new Map<string, AltchaWidget>();
	private responseMap = new Map<string, string>();

	constructor(endpoint: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://cdn.jsdelivr.net/gh/altcha-org/altcha/dist/altcha.min.js",
				scriptOptions,
			},
			endpoint,
		);
	}

	async init() {
		await this.loadProviderScript({ type: "module", async: true, defer: true });

		if (typeof window !== "undefined" && customElements) {
			await customElements.whenDefined("altcha-widget");
		}
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "element">, callbacks?: CaptchaCallbacks): string {
		const widget = document.createElement("altcha-widget") as AltchaWidget;
		widget.setAttribute("challengeurl", this.identifier);

		for (const [key, value] of Object.entries(options ?? {})) {
			if (value === undefined || value === null) continue;

			if (EVENT_OPTIONS.has(key)) {
				if (typeof value === "function") widget.addEventListener(key.slice(2), value as EventListener);
			} else if (value !== false) {
				widget.setAttribute(key, value === true ? "" : String(value));
			}
		}

		const widgetId = createWidgetId("altcha-widget");
		widget.id = widgetId;

		widget.addEventListener("verified", (event: AltchaVerifiedEvent) => {
			this.responseMap.set(widgetId, event.detail.payload);
			callbacks?.onSolve?.(event.detail.payload);
		});

		widget.addEventListener("statechange", (event: AltchaStateChangeEvent) => {
			if (event.detail.state === "error") {
				callbacks?.onError?.(new Error("Altcha verification failed"));
			}
		});

		widget.addEventListener("load", () => callbacks?.onReady?.());

		this.widgetMap.set(widgetId, widget);
		element.appendChild(widget);

		return widgetId;
	}

	reset(widgetId: string) {
		this.widgetMap.get(widgetId)?.reset();
		this.responseMap.delete(widgetId);
	}

	async execute(widgetId: string) {
		await this.widgetMap.get(widgetId)?.verify();
	}

	destroy(widgetId: string) {
		this.widgetMap.get(widgetId)?.remove();
		this.widgetMap.delete(widgetId);
		this.responseMap.delete(widgetId);
	}

	getResponse(widgetId: string): string {
		return this.responseMap.get(widgetId) ?? "";
	}
}
