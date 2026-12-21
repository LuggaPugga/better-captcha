import { type CaptchaCallbacks, type CaptchaHandle, Provider, type ScriptOptions } from "../../provider";
import { createWidgetId } from "../../utils/widget-id";
import type { GlobalTSec, RenderParameters } from "./types";

export type TSecHandle = CaptchaHandle<GlobalTSec.TencentCaptchaResult | null>;

export class TSecProvider extends Provider<
	Omit<RenderParameters, "sitekey">,
	TSecHandle,
	GlobalTSec.TencentCaptchaResult | null,
	GlobalTSec.TencentCaptchaResult
> {
	private widgetMap = new Map<string, GlobalTSec.TencentCaptcha>();

	constructor(sitekey: string, scriptOptions?: ScriptOptions) {
		super(
			{
				scriptUrl: "https://ca.turing.captcha.qcloud.com/TJNCaptcha-global.js",
				scriptOptions,
			},
			sitekey,
		);
	}

	async init() {
		await this.loadProviderScript({ async: true, defer: true });
	}

	render(
		element: HTMLElement,
		options?: Omit<RenderParameters, "sitekey">,
		callbacks?: CaptchaCallbacks<GlobalTSec.TencentCaptchaResult>,
	) {
		const renderOptions: Omit<RenderParameters, "sitekey"> = { ...options };
		renderOptions.ready ??= () => {
			callbacks?.onReady?.();
			return { sdkView: { width: element.offsetWidth, height: element.offsetHeight } };
		};

		const onStateChange: GlobalTSec.TencentCaptchaStateChangeFn = (res) => {
			if (res.ret === 0) {
				callbacks?.onSolve?.(res);
			} else if (res.errCode || res.errorMessage) {
				callbacks?.onError?.(new Error(`Captcha error: ${res.errCode} - ${res.errorMessage}`));
			}
		};

		element.id ||= createWidgetId("tsec-widget");
		const captcha = new window.TencentCaptcha(element, this.identifier, onStateChange, renderOptions);
		captcha.show();
		this.widgetMap.set(element.id, captcha);
		return element.id;
	}

	reset(widgetId: string) {
		this.widgetMap.get(widgetId)?.reload();
	}

	async execute(widgetId: string) {
		this.widgetMap.get(widgetId)?.show();
	}

	destroy(widgetId: string) {
		this.widgetMap.get(widgetId)?.destroy();
		this.widgetMap.delete(widgetId);
	}

	getResponse(widgetId: string): GlobalTSec.TencentCaptchaResult | null {
		return this.widgetMap.get(widgetId)?.getTicket() ?? null;
	}
}
