import { useCaptchaController } from "@better-captcha/qwik";
import { Prosopo, type ProsopoHandle, type RenderParameters } from "@better-captcha/qwik/provider/prosopo";
import { $, component$, useSignal } from "@builder.io/qwik";
import { type CaptchaComponentMode, RenderCaptcha } from "./render-captcha";

export const ProsopoTest = component$<{ mode: CaptchaComponentMode }>(({ mode }) => {
	const controller = useCaptchaController<ProsopoHandle>();
	const options = useSignal<Omit<RenderParameters, "siteKey">>({
		theme: "light",
		callback: $((response: string) => {
			console.log("Prosopo CAPTCHA verified:", response);
		}),
		"error-callback": $((error: string) => {
			console.error("Prosopo CAPTCHA error:", error);
		}),
	});
	const response = useSignal<string | null>(null);
	const solved = useSignal<boolean>(false);

	const handleSolve$ = $((token: string) => {
		solved.value = true;
		console.log("Captcha solved with token:", token);
	});

	return (
		<div>
			<RenderCaptcha
				mode={mode}
				provider="prosopo"
				component={Prosopo}
				controller={controller}
				options={options.value}
				sitekey="5EARALUe4HXQwKo5KanZSGGKqJV4VTaytpezFwv8ZHbZewmh"
				onSolve$={handleSolve$}
			/>
			{solved.value && <p id="captcha-solved">Captcha Solved!</p>}
			<button
				type="button"
				onClick$={() => {
					controller.value?.destroy();
				}}
			>
				Destroy
			</button>
			<button
				type="button"
				onClick$={() => {
					controller.value?.reset();
					solved.value = false;
					response.value = null;
				}}
			>
				Reset
			</button>
			<button
				type="button"
				onClick$={() => {
					controller.value?.execute();
				}}
			>
				Execute
			</button>
			<button
				type="button"
				onClick$={async () => {
					await controller.value?.render();
				}}
			>
				Render
			</button>
			<button
				type="button"
				onClick$={() => {
					const captchaResponse = controller.value?.getResponse() || "No response";
					response.value = captchaResponse;
				}}
			>
				Get Response
			</button>
			<button
				type="button"
				onClick$={() => {
					const themes = ["light", "dark"];
					const currentTheme = options.value.theme || "light";
					const currentIndex = themes.indexOf(currentTheme as string);
					const nextIndex = (currentIndex + 1) % themes.length;
					options.value = {
						...options.value,
						theme: themes[nextIndex] as RenderParameters["theme"],
					};
				}}
			>
				Change Theme
			</button>
			{response.value && <p id="captcha-response">{response.value}</p>}
		</div>
	);
});
