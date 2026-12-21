export interface RenderParameters {
	/** Public URL of your FCaptcha server, which also serves the script unless `overrideScriptUrl` is set. */
	serverUrl: string;
	action?: string;
	/** Custom data signed into the token and returned by server-side verification. */
	cdata?: string;
	/** Minimum observation time in milliseconds. Defaults to 2000. */
	minCollectionTime?: number;
	/** Add a hidden input with the token. Defaults to true. */
	responseField?: boolean;
	/** Name of the hidden input. Defaults to `fcaptcha_token`. */
	responseFieldName?: string;
}

export interface FCaptchaResult {
	success: boolean;
	token?: string;
}

export interface FCaptchaSession {
	id: string;
	execute(action?: string, cdata?: string): Promise<FCaptchaResult>;
	destroy(): void;
}

export interface FCaptchaApi {
	invisible(options: {
		siteKey: string;
		serverUrl: string;
		minCollectionTime: number;
		autoScore: false;
	}): FCaptchaSession;
}
