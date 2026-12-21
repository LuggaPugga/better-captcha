// https://docs.prosopo.io/en/basics/client-side-rendering/

export type WidgetApi = {
	/** Render a new widget into the DOM. */
	render: RenderWidgetFunction;
	/** Reset one widget, or all widgets without an ID. */
	reset: (widgetId?: string) => Promise<void>;
	/** Remove one widget, or all widgets without an ID. */
	remove: (widgetId?: string) => void;
	/** Start verification for one widget, or for all widgets without an ID. */
	execute: (widgetId?: string) => void;
	/** Ready function to initialize when DOM is ready. */
	ready: (fn: () => void) => void;
};

export type RenderWidgetFunction = (element: HTMLElement, options: RenderParameters) => Promise<string>;

export type CaptchaType = "frictionless" | "pow" | "image";

// auto is not natively supported by the Prosopo API, but it is supported by the better-captcha library.
export type Theme = "light" | "dark" | "auto";

export type CallbackFunction = (output: string) => void;

/** Colours as hex codes, such as `#0a7d3b`. Any colour left out keeps the theme's default. */
export type Palette = {
	/** The ticked checkbox, buttons, focus rings and selected images. Often the only colour you need, as shades and button text are derived from it. */
	primary?: string;
	/** The widget and the challenge panels. */
	surface?: string;
	/** The challenge dialog. */
	background?: string;
	/** Labels and headings. */
	text?: string;
	/** Hints under the challenge prompt. */
	textSecondary?: string;
	/** The widget outline and image tiles. */
	border?: string;
	/** Error messages. */
	error?: string;
};

export type RenderParameters = {
	/** The site key for the widget. */
	siteKey: string;
	/**
	 * @deprecated Ignored by current Procaptcha versions. The CAPTCHA type is set per site key in the Prosopo portal.
	 */
	captchaType?: CaptchaType;
	/** The theme of the widget. Defaults to light. */
	theme?: Theme;
	/** Called with the response token after successful verification. */
	callback?: string | CallbackFunction;
	/** Called when an error occurs. */
	"error-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA challenge expires. */
	"chalexpired-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA is closed. */
	"close-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA is opened. */
	"open-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA solution expires. */
	"expired-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA challenge fails. */
	"failed-callback"?: string | CallbackFunction;
	/** Called when the CAPTCHA is reset. */
	"reset-callback"?: string | CallbackFunction;
	/** The language of the CAPTCHA widget. Defaults to en. */
	language?: string;
	/** Whether to use Web3 mode. */
	web3?: boolean;
	/** Size of the widget. */
	size?: "normal" | "invisible";
	/** Your own colours for the widget. */
	palette?: Palette;
	/** Corner style. Defaults to rounded. */
	shape?: "rounded" | "square";
	/** A CSS font list, such as `"Inter", sans-serif`. The font must already be loaded on the page. */
	font?: string;
	/** Where the challenge opens: centred over the page, or anchored to the widget. Defaults to popup. */
	placement?: "popup" | "float";
	/** Keep captcha traffic on Prosopo provider nodes in one region, including retries. Unset uses the whole network. */
	region?: "eu";
};
