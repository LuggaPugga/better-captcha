import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { createWidgetId } from "../../utils/widget-id";
import type { Geetest, RenderParameters } from "./types";

export type GeetestHandle = CaptchaHandle<Geetest.ValidateResult | false>;

export class GeetestProvider extends Provider<
	Omit<RenderParameters, "captchaId">,
	GeetestHandle,
	Geetest.ValidateResult | false,
	Geetest.ValidateResult
> {
	private widgetMap = new Map<string, Geetest.Geetest>();

	constructor(captchaId: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://static.geetest.com/v4/gt4.js",
				scriptOptions,
			},
			captchaId,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true });
	}

	async render(
		element: HTMLElement,
		options?: Omit<RenderParameters, "captchaId">,
		callbacks?: CaptchaCallbacks<Geetest.ValidateResult>,
	) {
		const renderOptions: RenderParameters = { ...options, captchaId: this.identifier };
		element.id ||= createWidgetId("geetest-captcha");
		const widgetId = element.id;

		return new Promise<string>((resolve) => {
			window.initGeetest4(renderOptions, (captcha: Geetest.Geetest) => {
				this.widgetMap.set(widgetId, captcha);

				if (renderOptions.product !== "bind") captcha.appendTo(element);

				captcha.onReady(() => callbacks?.onReady?.());
				captcha.onSuccess(() => {
					const result = captcha.getValidate();
					if (result) callbacks?.onSolve?.(result);
				});
				captcha.onError((error) => callbacks?.onError?.(new Error(error.msg)));

				resolve(widgetId);
			});
		});
	}

	reset(widgetId: string) {
		this.widgetMap.get(widgetId)?.reset();
	}

	async execute(widgetId: string) {
		this.widgetMap.get(widgetId)?.showCaptcha();
	}

	destroy(widgetId: string) {
		this.widgetMap.get(widgetId)?.destroy();
		this.widgetMap.delete(widgetId);
	}

	getResponse(widgetId: string): Geetest.ValidateResult | false {
		return this.widgetMap.get(widgetId)?.getValidate() ?? false;
	}
}
