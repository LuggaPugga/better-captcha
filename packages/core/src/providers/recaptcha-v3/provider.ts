import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import type { ReCaptcha } from "../recaptcha/types";
import type { RenderParameters } from "./types";

declare global {
	interface Window {
		grecaptcha: ReCaptcha.ReCaptcha;
	}
}

export type ReCaptchaV3Handle = CaptchaHandle;

const TOKEN_LIFETIME = 2 * 60 * 1000;

export class ReCaptchaV3Provider extends Provider<RenderParameters, ReCaptchaV3Handle> {
	private tokens = new Map<string, { token: string; expiresAt: number }>();

	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(sitekey)}`,
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true });
	}

	private async executeToken(action: string): Promise<string> {
		const token = await window.grecaptcha.execute(this.identifier, { action });
		if (typeof token !== "string" || !token.trim()) {
			throw new Error("reCAPTCHA v3 returned an invalid token");
		}
		this.tokens.set(action, { token, expiresAt: Date.now() + TOKEN_LIFETIME });
		return token;
	}

	async render(_element: HTMLElement, options?: RenderParameters, callbacks?: CaptchaCallbacks): Promise<string> {
		const action = options?.action;
		if (!action) throw new Error("reCAPTCHA v3 requires an 'action' parameter");

		await new Promise<void>((resolve) => window.grecaptcha.ready(resolve));
		const token = await this.executeToken(action);
		queueMicrotask(() => {
			callbacks?.onReady?.();
			callbacks?.onSolve?.(token);
		});
		return action;
	}

	reset(widgetId: string) {
		this.tokens.delete(widgetId);
	}

	async execute(widgetId: string): Promise<void> {
		await this.executeToken(widgetId);
	}

	destroy(widgetId: string) {
		this.tokens.delete(widgetId);
	}

	getResponse(widgetId: string): string {
		const entry = this.tokens.get(widgetId);
		return entry && Date.now() < entry.expiresAt ? entry.token : "";
	}
}
