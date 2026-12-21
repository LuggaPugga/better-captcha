export function getSystemTheme(): "light" | "dark" {
	if (typeof window === "undefined") {
		return "light";
	}
	const theme = window.matchMedia("(prefers-color-scheme: dark)");
	return theme.matches ? "dark" : "light";
}

/** Copy the options, replacing `theme: "auto"` with the current system theme. */
export function resolveTheme<T extends { theme?: unknown }>(options: T | undefined): T {
	const resolved = { ...options } as T;
	if (resolved.theme === "auto") resolved.theme = getSystemTheme();
	return resolved;
}
