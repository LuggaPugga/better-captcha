<script lang="ts">
	import type { ProsopoHandle, RenderParameters } from "@better-captcha/svelte/provider/prosopo";
	import Prosopo from "@better-captcha/svelte/provider/prosopo";
	import { writable } from "svelte/store";
	import RenderCaptcha from "./render-captcha.svelte";
	import type { CaptchaComponentMode } from "./render-captcha.types";

	let { mode }: { mode: CaptchaComponentMode } = $props();

	let captchaRef: RenderCaptcha<ProsopoHandle> | undefined;
	const response = writable<string | null>(null);
	const error = writable<Error | null>(null);
	const solved = writable<boolean>(false);

	let options = $state<Omit<RenderParameters, "siteKey">>({
		theme: "light",
	});

	function onReady(handle: ProsopoHandle) {
		console.log("Captcha ready!", handle);
	}

	function onError(err: Error) {
		error.set(err);
		console.error("Captcha error:", err);
	}

	function onSolve(token: string) {
		solved.set(true);
		console.log("Captcha solved with token:", token);
	}

	function handleDestroy() {
		captchaRef?.destroy();
	}

	function handleReset() {
		captchaRef?.reset();
		solved.set(false);
		response.set(null);
	}

	async function handleExecute() {
		await captchaRef?.execute();
	}

	async function handleRender() {
		await captchaRef?.render();
	}

	function handleGetResponse() {
		const captchaResponse = captchaRef?.getResponse() || "No response";
		response.set(captchaResponse);
	}

	function handleChangeTheme() {
		const themes = ["light", "dark"] as const;
		const currentTheme = options.theme || "light";
		const currentIndex = themes.indexOf(currentTheme === "auto" ? "light" : currentTheme);
		const nextIndex = (currentIndex + 1) % themes.length;
		options = { ...options, theme: themes[nextIndex] };
	}
</script>

<div>
	<h3>Prosopo Test</h3>
	<RenderCaptcha
		{mode}
		provider="prosopo"
		component={Prosopo}
		bind:this={captchaRef}
		sitekey="5EARALUe4HXQwKo5KanZSGGKqJV4VTaytpezFwv8ZHbZewmh"
		{options}
		onready={onReady}
		onerror={onError}
		onSolve={onSolve}
	/>
	{#if $solved}
		<p id="captcha-solved">Captcha Solved!</p>
	{/if}
	<div style="margin-top: 10px">
		<button type="button" onclick={handleDestroy}>Destroy</button>
		<button type="button" onclick={handleReset}>Reset</button>
		<button type="button" onclick={handleExecute}>Execute</button>
		<button type="button" onclick={handleRender}>Render</button>
		<button type="button" onclick={handleGetResponse}>Get Response</button>
		<button type="button" onclick={handleChangeTheme}>Change Theme</button>
	</div>
	{#if $response}
		<p id="captcha-response">{$response}</p>
	{/if}
	{#if $error}
		<p style="color: red">Error: {$error.message}</p>
	{/if}
</div>
