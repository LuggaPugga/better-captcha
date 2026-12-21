import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { resolveTheme } from "../../utils/theme";
import { createWidgetId } from "../../utils/widget-id";
import type { CapErrorEvent, CapSolveEvent, CapWidget, RenderParameters } from "./types";

const EVENT_OPTIONS = new Set(["onsolve", "onprogress", "onreset", "onerror"]);

const DARK_THEME = {
	background: "#1a1a1a",
	"border-color": "#4444448f",
	color: "#e0e0e0",
	"checkbox-background": "#2a2a2a91",
	"checkbox-border": "1px solid #666666d1",
	"spinner-background-color": "#333",
	"spinner-color": "#fff",
};

export type CapWidgetHandle = CaptchaHandle;

export class CapWidgetProvider extends Provider<Omit<RenderParameters, "element">, CapWidgetHandle> {
	private widgetMap = new Map<string, CapWidget>();

	constructor(endpoint: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://cdn.jsdelivr.net/npm/@cap.js/widget@0.1.30",
				scriptOptions,
			},
			endpoint,
		);
	}

	async init() {
		await this.loadProviderScript({ type: "module", async: true, defer: true });

		if (typeof window !== "undefined" && customElements) {
			await customElements.whenDefined("cap-widget");
		}
	}

	render(element: HTMLElement, options?: Omit<RenderParameters, "element">, callbacks?: CaptchaCallbacks): string {
		const widget = document.createElement("cap-widget") as CapWidget;
		widget.setAttribute("data-cap-api-endpoint", this.identifier);

		const { theme, ...attributes } = resolveTheme(options);
		if (theme === "dark") {
			for (const [name, value] of Object.entries(DARK_THEME)) widget.style.setProperty(`--cap-${name}`, value);
		}

		for (const [key, value] of Object.entries(attributes)) {
			if (value === undefined || value === null) continue;

			if (!EVENT_OPTIONS.has(key)) {
				// workerCount -> data-cap-worker-count; names that are already attributes pass through.
				const name = /[A-Z]/.test(key) ? `data-cap-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}` : key;
				widget.setAttribute(name, String(value));
			} else if (typeof value === "function") {
				widget.addEventListener(key.slice(2), value as EventListener);
			} else if (typeof value === "string") {
				widget.setAttribute(key, value);
			}
		}

		const widgetId = createWidgetId("cap-widget");
		widget.id = widgetId;

		widget.addEventListener("solve", (event: CapSolveEvent) => callbacks?.onSolve?.(event.detail.token));
		widget.addEventListener("error", (event: CapErrorEvent) => callbacks?.onError?.(event.detail.message));
		queueMicrotask(() => callbacks?.onReady?.());

		this.widgetMap.set(widgetId, widget);
		element.appendChild(widget);

		return widgetId;
	}

	reset(widgetId: string) {
		this.widgetMap.get(widgetId)?.reset();
	}

	async execute(widgetId: string) {
		await this.widgetMap.get(widgetId)?.solve();
	}

	destroy(widgetId: string) {
		this.widgetMap.get(widgetId)?.remove();
		this.widgetMap.delete(widgetId);
	}

	getResponse(widgetId: string): string {
		return this.widgetMap.get(widgetId)?.token ?? "";
	}
}
