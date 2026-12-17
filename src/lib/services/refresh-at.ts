import { invalidateAll } from '$app/navigation';

/** Refresh against the server at an event boundary, independent of the browser's clock. */
export function refreshAt(deadline: string, serverTime: number) {
	const delay = Date.parse(deadline) - serverTime;
	const started = performance.now();
	let timer: number;

	function schedule() {
		const remaining = delay - (performance.now() - started);
		if (remaining <= 0) void invalidateAll();
		else timer = window.setTimeout(schedule, Math.min(remaining + 1, 2_147_483_647));
	}

	schedule();
	return () => window.clearTimeout(timer);
}
