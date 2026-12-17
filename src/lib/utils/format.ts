import type { PublicEventState } from '#lib/types.js';

export const EVENT_TIME_ZONE = 'America/New_York';

function timeZoneParts(date: Date, timeZone: string) {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(date);

	return Object.fromEntries(parts.map((part) => [part.type, part.value])) as Record<
		string,
		string | undefined
	>;
}

/**
 * Interpret a datetime-local value as wall-clock time in the configured event
 * timezone, then return the corresponding absolute instant.
 */
export function zonedDateTimeToDate(value: string, timeZone = 'UTC'): Date | null {
	if (!value) return null;
	if (/[zZ]|[+-]\d\d:\d\d$/.test(value)) {
		const direct = new Date(value);
		return Number.isNaN(direct.getTime()) ? null : direct;
	}

	const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
	if (!match) return null;

	const [, year, month, day, hour, minute, second = '00'] = match;
	const desiredWallClock = Date.UTC(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hour),
		Number(minute),
		Number(second)
	);
	const requested = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
	// Date.UTC rolls invalid calendar values forward instead of rejecting them.
	if (new Date(desiredWallClock).toISOString().slice(0, 19) !== requested) return null;

	// For an ambiguous fall-back time, this converges on the earlier of the two
	// occurrences. A nonexistent spring-forward time fails the round-trip below.
	let instant = desiredWallClock;
	for (let iteration = 0; iteration < 2; iteration++) {
		const parts = timeZoneParts(new Date(instant), timeZone);
		const representedWallClock = Date.UTC(
			Number(parts.year),
			Number(parts.month) - 1,
			Number(parts.day),
			Number(parts.hour),
			Number(parts.minute),
			Number(parts.second)
		);
		instant += desiredWallClock - representedWallClock;
	}

	const date = new Date(instant);
	if (Number.isNaN(date.getTime())) return null;

	const finalParts = timeZoneParts(date, timeZone);
	const finalWallClock = Date.UTC(
		Number(finalParts.year),
		Number(finalParts.month) - 1,
		Number(finalParts.day),
		Number(finalParts.hour),
		Number(finalParts.minute),
		Number(finalParts.second)
	);

	return finalWallClock === desiredWallClock ? date : null;
}

export function eventDateInput(value: string, timezone: string): string {
	const date = zonedDateTimeToDate(value, timezone);
	if (!date) return '';
	const { year, month, day, hour, minute, second } = timeZoneParts(date, EVENT_TIME_ZONE);
	return `${year}-${month}-${day}T${hour}:${minute}${second === '00' ? '' : `:${second}`}`;
}

export function formatEventDate(value: string, timezone = 'UTC'): string {
	const date = zonedDateTimeToDate(value, timezone);
	if (!date) return 'to be announced';
	return new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		timeZone: timezone
	}).format(date);
}

export function formatEventDateTime(value: string, timezone = 'UTC'): string {
	const date = zonedDateTimeToDate(value, timezone);
	if (!date) return 'not configured';
	return new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hour12: false,
		timeZone: timezone
	}).format(date);
}

export function formatSubmittedAt(value: string): string {
	const date = new Date(value);
	return new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hour12: false
	}).format(date);
}

export function humanState(state: PublicEventState): string {
	return {
		open: 'Registration open',
		upcoming: 'Upcoming event',
		progress: 'Build in progress',
		tba: 'To be announced',
		complete: 'Event complete'
	}[state];
}
