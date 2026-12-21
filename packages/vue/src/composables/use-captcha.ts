import type { CaptchaHandle, CaptchaState } from "@better-captcha/core";
import { type Ref, ref, type ShallowRef, shallowRef, watch } from "vue";

export function useCaptcha<TResponse = string, THandle extends CaptchaHandle<TResponse> = CaptchaHandle<TResponse>>(): UseCaptchaReturn<TResponse, THandle> {
	const captchaRef: ShallowRef<THandle | null> = shallowRef(null);
	const state = ref<CaptchaState>({
		loading: true,
		error: null,
		ready: false,
	});

	watch(
		captchaRef,
		(handle) => {
			if (handle) {
				state.value = handle.getComponentState();
			}
		},
		{ immediate: true },
	);

	return {
		captchaRef,
		state,
		execute: async () => captchaRef.value?.execute(),
		reset: () => captchaRef.value?.reset(),
		destroy: () => captchaRef.value?.destroy(),
		getResponse: () => captchaRef.value?.getResponse(),
	};
}

export type UseCaptchaReturn<
	TResponse = string,
	THandle extends CaptchaHandle<TResponse> = CaptchaHandle<TResponse>,
> = {
	captchaRef: ShallowRef<THandle | null>;
	state: Ref<CaptchaState>;
	execute: () => Promise<void>;
	reset: () => void;
	destroy: () => void;
	getResponse: () => TResponse | undefined;
};
