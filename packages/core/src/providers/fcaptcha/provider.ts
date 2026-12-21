import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import type { FCaptchaApi, FCaptchaSession, RenderParameters } from "./types";

declare global {
	interface Window {
		FCaptcha: FCaptchaApi;
	}
}

export type FCaptchaHandle = CaptchaHandle;

interface Widget {
	session: FCaptchaSession;
	options: RenderParameters;
	callbacks?: CaptchaCallbacks;
	/** Holds the token, also when it is not attached to the page. */
	field: HTMLInputElement;
	pending?: Promise<void>;
}

/** FCaptcha itself can hold back an execution for up to 30 seconds. */
const EXECUTION_TIMEOUT = 60_000;

export class FCaptchaProvider extends Provider<RenderParameters, FCaptchaHandle> {
	private widgets = new Map<string, Widget>();

	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super({ scriptUrl: "", scriptOptions }, sitekey);
	}

	/** The script is served by the FCaptcha server, which is only known once options are passed to render(). */
	async init() {}

	private createSession({ serverUrl, minCollectionTime = 2000 }: RenderParameters) {
		return window.FCaptcha.invisible({ siteKey: this.identifier, serverUrl, minCollectionTime, autoScore: false });
	}

	async render(element: HTMLElement, options?: RenderParameters, callbacks?: CaptchaCallbacks): Promise<string> {
		if (!options?.serverUrl) throw new Error("FCaptcha requires a 'serverUrl' option");
		const serverUrl = options.serverUrl.replace(/\/+$/, "");

		this.config.scriptUrl = `${serverUrl}/fcaptcha.js`;
		await this.loadProviderScript({ async: true, defer: true });

		const field = document.createElement("input");
		field.type = "hidden";
		field.name = options.responseFieldName ?? "fcaptcha_token";
		if (options.responseField !== false) element.appendChild(field);

		const widgetOptions = { ...options, serverUrl };
		const session = this.createSession(widgetOptions);
		this.widgets.set(session.id, { session, options: widgetOptions, callbacks, field });
		queueMicrotask(() => callbacks?.onReady?.());
		return session.id;
	}

	reset(widgetId: string) {
		const widget = this.widgets.get(widgetId);
		if (!widget) return;
		widget.session.destroy();
		widget.field.value = "";
		// A new object, so that an execution still running on the old one is ignored.
		this.widgets.set(widgetId, { ...widget, session: this.createSession(widget.options), pending: undefined });
	}

	async execute(widgetId: string) {
		const widget = this.widgets.get(widgetId);
		if (!widget) return;
		widget.pending ??= this.requestToken(widgetId, widget).finally(() => {
			widget.pending = undefined;
		});
		await widget.pending;
	}

	private async requestToken(widgetId: string, widget: Widget) {
		const { session, options, callbacks, field } = widget;
		const isCurrent = () => this.widgets.get(widgetId) === widget;
		const timeoutError = new Error("FCaptcha execution timed out");
		let timer: ReturnType<typeof setTimeout> | undefined;
		field.value = "";

		try {
			const timeout = new Promise<never>((_, reject) => {
				timer = setTimeout(() => reject(timeoutError), EXECUTION_TIMEOUT + (options.minCollectionTime ?? 0));
			});
			const { success, token } = await Promise.race([session.execute(options.action, options.cdata), timeout]);
			if (!isCurrent()) throw new Error("FCaptcha execution was cancelled");
			if (!success || !token) throw new Error("FCaptcha did not return a token");

			field.value = token;
			queueMicrotask(() => callbacks?.onSolve?.(token));
		} catch (error) {
			if (isCurrent()) {
				// Executions queue per session, so a stalled one would block every retry.
				if (error === timeoutError) this.reset(widgetId);
				callbacks?.onError?.(error instanceof Error ? error : String(error));
			}
			throw error;
		} finally {
			clearTimeout(timer);
		}
	}

	destroy(widgetId: string) {
		const widget = this.widgets.get(widgetId);
		if (!widget) return;
		this.widgets.delete(widgetId);
		widget.session.destroy();
		widget.field.remove();
	}

	getResponse(widgetId: string): string {
		return this.widgets.get(widgetId)?.field.value ?? "";
	}
}
