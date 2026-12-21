let counter = 0;

/** Create a widget ID that is unique across every provider instance on the page. */
export function createWidgetId(prefix: string): string {
	return `${prefix}-${++counter}`;
}
