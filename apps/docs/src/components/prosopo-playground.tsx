"use client";
import type { Palette, RenderParameters } from "@better-captcha/react/provider/prosopo";
import { Prosopo } from "@better-captcha/react/provider/prosopo";
import { useMemo, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./ui/select";

const demoSiteKeys = {
	Frictionless: "5E4cPqnS4V8tNZidckPkMBmN9UKU2hTXDY68spxSXtStjp7S",
	"Proof of work": "5Ckk8GLu5f3R2MaTZVwZzkVHdDDe8JBDKPpiB32Q6cHbtSDs",
	Puzzle: "5G6BUzUVqcWoaSq66j4qG6MH6m3NJoPLbNLWpYGvCd4oJmaf",
	"Icon order": "5Dw8Qbg68nuzzDeeoaf3p7w7rmbhxxFfdLQdCZJMRoALpyVS",
	Image: "5Fe3wTxSGtMhW8KfqSW8mTBsv5f1gEus24bXDfnitp9pwqX6",
} as const;

type DemoCaptchaType = keyof typeof demoSiteKeys;

type StylePreset = {
	palette?: Palette;
	font?: string;
};

const stylePresets: Record<string, StylePreset> = {
	Default: {},
	Green: { palette: { primary: "#0a7d3b" } },
	"Orange serif": { palette: { primary: "#f97316" }, font: "Georgia, serif" },
	Pink: {
		palette: { primary: "#e11d48", surface: "#ffe4e6", border: "#fda4af", text: "#4c0519" },
	},
	Navy: {
		palette: { primary: "#60a5fa", surface: "#111827", text: "#f9fafb", border: "#374151" },
	},
};

type Options = Omit<RenderParameters, "siteKey">;

const optionLabel = (value: string): string =>
	value === "eu" ? "EU only" : value.charAt(0).toUpperCase() + value.slice(1);

function OptionSelect<T extends string>({
	label,
	value,
	values,
	onChange,
}: {
	label: string;
	value: T;
	values: readonly T[];
	onChange: (value: T) => void;
}) {
	return (
		<div className="flex flex-col gap-1">
			<span className="text-xs font-medium text-fd-muted-foreground">{label}</span>
			<Select value={value} onValueChange={(next) => onChange(next as T)}>
				<SelectTrigger aria-label={label} className="w-full">
					{optionLabel(value)}
				</SelectTrigger>
				<SelectContent>
					{values.map((item) => (
						<SelectItem key={item} value={item}>
							{optionLabel(item)}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

type PlaygroundConfig = {
	captchaType: DemoCaptchaType;
	theme: NonNullable<Options["theme"]>;
	shape: NonNullable<Options["shape"]>;
	placement: NonNullable<Options["placement"]>;
	region: "global" | "eu";
	stylePreset: string;
	primary?: string;
};

const initialConfig: PlaygroundConfig = {
	captchaType: "Frictionless",
	theme: "light",
	shape: "rounded",
	placement: "popup",
	region: "global",
	stylePreset: "Default",
};

export function ProsopoPlayground() {
	const [config, setConfig] = useState<PlaygroundConfig>(initialConfig);
	const [token, setToken] = useState<string>("");
	const colorTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

	const updateConfig = (change: Partial<PlaygroundConfig>) => {
		clearTimeout(colorTimer.current);
		setConfig((current) => ({ ...current, ...change }));
		setToken("");
	};

	const renderOptions = useMemo<Options>(() => {
		const preset = stylePresets[config.stylePreset] ?? {};
		const palette: Palette | undefined =
			config.primary === undefined ? preset.palette : { ...preset.palette, primary: config.primary };
		return {
			theme: config.theme,
			shape: config.shape,
			placement: config.placement,
			...(palette && { palette }),
			...(preset.font && { font: preset.font }),
			...(config.region === "eu" && { region: "eu" }),
			"expired-callback": () => setToken(""),
		};
	}, [config]);

	return (
		<div className="space-y-4">
			<form onSubmit={(event) => event.preventDefault()} className="space-y-2">
				<Prosopo
					sitekey={demoSiteKeys[config.captchaType]}
					options={renderOptions}
					onSolve={setToken}
				/>
				<p className="text-xs text-fd-muted-foreground" aria-live="polite">
					{token ? `Solved. Token: ${token.slice(0, 24)}…` : "Not solved yet"}
				</p>
			</form>

			<div className="grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
				<OptionSelect
					label="CAPTCHA type"
					value={config.captchaType}
					values={Object.keys(demoSiteKeys) as DemoCaptchaType[]}
					onChange={(captchaType) => updateConfig({ captchaType })}
				/>
				<OptionSelect
					label="Theme"
					value={config.theme}
					values={["light", "dark", "auto"] as const}
					onChange={(theme) => updateConfig({ theme })}
				/>
				<OptionSelect
					label="Corners"
					value={config.shape}
					values={["rounded", "square"] as const}
					onChange={(shape) => updateConfig({ shape })}
				/>
				<OptionSelect
					label="Placement"
					value={config.placement}
					values={["popup", "float"] as const}
					onChange={(placement) => updateConfig({ placement })}
				/>
				<OptionSelect
					label="Region"
					value={config.region}
					values={["global", "eu"] as const}
					onChange={(region) => updateConfig({ region })}
				/>
				<OptionSelect
					label="Style"
					value={config.stylePreset}
					values={Object.keys(stylePresets)}
					onChange={(stylePreset) => updateConfig({ stylePreset, primary: undefined })}
				/>
				<label className="flex flex-col gap-1">
					<span className="text-xs font-medium text-fd-muted-foreground">Primary colour</span>
					<span className="border-input flex h-9 w-full items-center gap-2 rounded-md border px-3 text-sm shadow-xs dark:bg-input/30">
						<input
							type="color"
							// Uncontrolled, so that it follows the pointer while the widget waits for the final colour.
							key={config.stylePreset}
							defaultValue={renderOptions.palette?.primary ?? "#4f46e5"}
							onChange={({ target }) => {
								clearTimeout(colorTimer.current);
								colorTimer.current = setTimeout(() => updateConfig({ primary: target.value }), 300);
							}}
							className="size-5 cursor-pointer rounded border-0 bg-transparent p-0"
						/>
						<span className="font-mono text-xs">{renderOptions.palette?.primary ?? "theme default"}</span>
					</span>
				</label>
			</div>
		</div>
	);
}
