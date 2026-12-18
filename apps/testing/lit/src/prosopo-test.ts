import { Prosopo, type ProsopoHandle } from "@better-captcha/lit/provider/prosopo";
import { html, LitElement, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { createRef, type Ref, ref } from "lit/directives/ref.js";
import { type CaptchaComponentMode, type CaptchaRefElement, renderCaptcha } from "./render-captcha.js";

Prosopo;
type ProsopoCaptchaElement = CaptchaRefElement<ProsopoHandle>;

@customElement("prosopo-test")
export class ProsopoTest extends LitElement {
	@property({ type: String }) mode: CaptchaComponentMode = "dedicated";

	private captchaRef: Ref<ProsopoCaptchaElement> = createRef();

	@state()
	private theme: "light" | "dark" | "auto" = "light";

	@state()
	private response: string | null = null;

	@state()
	private solved = false;

	private options = this.buildOptions();

	protected createRenderRoot() {
		return this;
	}

	private handleSolve = (token: string) => {
		this.solved = true;
		console.log("Captcha solved with token:", token);
	};

	private handleDestroy() {
		this.captchaRef.value?.getHandle()?.destroy();
	}

	private handleReset() {
		this.captchaRef.value?.getHandle()?.reset();
		this.solved = false;
		this.response = null;
	}

	private handleExecute() {
		this.captchaRef.value?.getHandle()?.execute();
	}

	private async handleRender() {
		await this.captchaRef.value?.getHandle()?.render();
	}

	private handleGetResponse() {
		const captchaResponse = this.captchaRef.value?.getHandle()?.getResponse() || "No response";
		this.response = captchaResponse;
	}

	private handleChangeTheme() {
		const themes = ["light", "dark", "auto"] as const;
		const currentIndex = themes.indexOf(this.theme);
		const nextIndex = (currentIndex + 1) % themes.length;
		this.theme = themes[nextIndex];
	}

	private buildOptions() {
		return {
			theme: this.theme,
			callback: (response: string) => {
				console.log("Prosopo CAPTCHA verified:", response);
				this.response = response;
			},
			"error-callback": (error: Error) => {
				console.error("Prosopo CAPTCHA error:", error);
			},
		};
	}

	protected willUpdate(changed: PropertyValues) {
		if (changed.has("theme")) {
			this.options = this.buildOptions();
		}
	}

	render() {
		const options = this.options;

		return html`
			<div>
				${renderCaptcha<string, ProsopoHandle>({
					mode: this.mode,
					provider: "prosopo",
					captchaRef: this.captchaRef,
					sitekey: "5EARALUe4HXQwKo5KanZSGGKqJV4VTaytpezFwv8ZHbZewmh",
					options,
					onSolve: this.handleSolve,
					dedicated: () => html`
						<prosopo-captcha
							${ref(this.captchaRef)}
							sitekey="5EARALUe4HXQwKo5KanZSGGKqJV4VTaytpezFwv8ZHbZewmh"
							.options=${options}
							.onSolve=${this.handleSolve}
						></prosopo-captcha>
					`,
				})}
				${this.solved ? html`<p id="captcha-solved">Captcha Solved!</p>` : ""}
				<button type="button" @click=${this.handleGetResponse}>Get Response</button>
				<button type="button" @click=${this.handleReset}>Reset</button>
				<button type="button" @click=${this.handleExecute}>Execute</button>
				<button type="button" @click=${this.handleRender}>Render</button>
				<button type="button" @click=${this.handleChangeTheme}>Change Theme</button>
				<button type="button" @click=${this.handleDestroy}>Destroy</button>
				${this.response ? html`<p id="captcha-response">${this.response}</p>` : ""}
			</div>
		`;
	}
}

declare global {
	interface HTMLElementTagNameMap {
		"prosopo-test": ProsopoTest;
	}
}
