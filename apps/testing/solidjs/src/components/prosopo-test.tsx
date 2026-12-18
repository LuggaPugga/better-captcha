import { createCaptchaController } from "@better-captcha/solidjs";
import { Prosopo, type ProsopoHandle } from "@better-captcha/solidjs/provider/prosopo";
import { createSignal } from "solid-js";
import { type CaptchaComponentMode, RenderCaptcha } from "./render-captcha";

export function ProsopoTest(props: { mode: CaptchaComponentMode }) {
	const controller = createCaptchaController<ProsopoHandle>();
	const [response, setResponse] = createSignal<string>("");
	const [theme, setTheme] = createSignal<"light" | "dark" | "auto">("light");
	const [solved, setSolved] = createSignal<boolean>(false);

	const handleGetResponse = () => {
		const captchaResponse = controller.handle()?.getResponse() || "No response";
		setResponse(captchaResponse);
	};

	const handleSolve = (token: string) => {
		setSolved(true);
		console.log("Captcha solved with token:", token);
	};

	return (
		<div>
			<h2>Prosopo Test</h2>

			<div>
				<RenderCaptcha
					mode={props.mode}
					provider="prosopo"
					component={Prosopo}
					controller={controller}
					sitekey="5EARALUe4HXQwKo5KanZSGGKqJV4VTaytpezFwv8ZHbZewmh"
					options={{
						theme: theme(),
						callback: (response: string) => {
							console.log("Prosopo CAPTCHA verified:", response);
							setResponse(response);
						},
						"error-callback": (error: unknown) => {
							console.error("Prosopo CAPTCHA error:", error);
						},
					}}
					onSolve={handleSolve}
				/>
				{solved() && <p id="captcha-solved">Captcha Solved!</p>}
			</div>

			<div>
				<button type="button" onClick={handleGetResponse}>
					Get Response
				</button>
				<button
					type="button"
					onClick={() => {
						controller.handle()?.reset();
						setSolved(false);
						setResponse("");
					}}
				>
					Reset
				</button>
				<button type="button" onClick={() => controller.handle()?.execute()}>
					Execute
				</button>
				<button
					type="button"
					onClick={() => {
						const themes = ["light", "dark", "auto"];
						const currentIndex = themes.indexOf(theme() || "auto");
						const nextIndex = (currentIndex + 1) % themes.length;
						setTheme(themes[nextIndex] as "light" | "dark" | "auto");
					}}
				>
					Change Theme
				</button>
				<button type="button" onClick={() => controller.handle()?.destroy()}>
					Destroy
				</button>
			</div>

			{response() && <p id="captcha-response">{response()}</p>}
		</div>
	);
}
