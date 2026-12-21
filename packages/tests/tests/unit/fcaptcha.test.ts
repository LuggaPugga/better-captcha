import { afterEach, beforeEach, expect, jest, mock, test } from "bun:test";
import { FCaptchaProvider } from "../../../core/src/providers/fcaptcha";
import type { FCaptchaResult } from "../../../core/src/providers/fcaptcha/types";

const options = { serverUrl: "https://captcha.example.test/base/", action: "contact", cdata: "request-1" };
const host = { appendChild: mock() };
const callbacks = { onReady: mock(), onSolve: mock(), onError: mock() };
const execute = mock<(action?: string, cdata?: string) => Promise<FCaptchaResult>>();
const destroy = mock();
const invisible = mock((_options: unknown) => ({ id: "session", execute, destroy }));

let provider: FCaptchaProvider;
const render = (extra = {}) => provider.render(host as unknown as HTMLElement, { ...options, ...extra }, callbacks);

beforeEach(() => {
	jest.clearAllMocks();
	execute.mockReset();
	execute.mockResolvedValue({ success: true, token: "token" });
	Object.assign(globalThis, {
		window: { FCaptcha: { invisible } },
		document: { createElement: () => ({ value: "", remove: mock() }) },
	});
	provider = new FCaptchaProvider("site-key", { autoLoad: false });
});

afterEach(() => {
	jest.useRealTimers();
	Reflect.deleteProperty(globalThis, "window");
	Reflect.deleteProperty(globalThis, "document");
});

test("requires a server URL and loads the script from it", async () => {
	await expect(provider.render(host as unknown as HTMLElement)).rejects.toThrow("serverUrl");
	await render();
	// biome-ignore lint/complexity/useLiteralKeys: bracket access reaches the protected field
	expect(provider["config"].scriptUrl).toBe("https://captcha.example.test/base/fcaptcha.js");
	expect(invisible).toHaveBeenCalledWith({
		siteKey: "site-key",
		serverUrl: "https://captcha.example.test/base",
		minCollectionTime: 2000,
		autoScore: false,
	});
});

test("only attaches the response field when wanted", async () => {
	await render({ responseField: false });
	expect(host.appendChild).not.toHaveBeenCalled();
	await render({ responseFieldName: "custom" });
	expect(host.appendChild.mock.calls[0]?.[0]).toMatchObject({ type: "hidden", name: "custom" });
});

test("shares concurrent executions and returns the token", async () => {
	const id = await render();
	await Promise.all([provider.execute(id), provider.execute(id)]);
	expect(execute).toHaveBeenCalledTimes(1);
	expect(execute).toHaveBeenCalledWith("contact", "request-1");
	expect(callbacks.onSolve).toHaveBeenCalledTimes(1);
	expect(callbacks.onSolve).toHaveBeenCalledWith("token");
	expect(provider.getResponse(id)).toBe("token");
});

test.each([{ success: false, token: "rejected" }, { success: true }])(
	"rejects %j and allows a retry",
	async (result) => {
		const id = await render();
		await provider.execute(id);
		execute.mockResolvedValueOnce(result);
		await expect(provider.execute(id)).rejects.toThrow("did not return a token");
		expect(callbacks.onError).toHaveBeenCalledTimes(1);
		expect(provider.getResponse(id)).toBe("");
		await provider.execute(id);
		expect(provider.getResponse(id)).toBe("token");
	},
);

test.each(["reset", "destroy"] as const)("ignores a result that arrives after %s", async (operation) => {
	const id = await render();
	const { promise, resolve } = Promise.withResolvers<FCaptchaResult>();
	execute.mockReturnValueOnce(promise);
	const execution = provider.execute(id);
	provider[operation](id);
	resolve({ success: true, token: "stale" });
	await expect(execution).rejects.toThrow("cancelled");
	expect(destroy).toHaveBeenCalledTimes(1);
	expect(callbacks.onSolve).not.toHaveBeenCalled();
	expect(callbacks.onError).not.toHaveBeenCalled();
	expect(provider.getResponse(id)).toBe("");
});

test("replaces a stalled session after a timeout", async () => {
	jest.useFakeTimers();
	const id = await render();
	execute.mockReturnValueOnce(new Promise(() => {}));
	const execution = provider.execute(id);
	jest.advanceTimersByTime(60_000);
	await expect(execution).rejects.toThrow("timed out");
	expect(callbacks.onError).toHaveBeenCalledTimes(1);
	expect(invisible).toHaveBeenCalledTimes(2);
	await provider.execute(id);
	expect(provider.getResponse(id)).toBe("token");
});
