import type { EventConfig, Registrant } from '#lib/types.js';
import { zonedDateTimeToDate } from './format.js';

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function normalizeTeamName(name: string): string {
	return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isValidEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function teamCode(name: string): string {
	return `HS-${name
		.trim()
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, '-')
		.replace(/^-|-$/g, '')}`;
}

export function teamChangesLockAt(event: EventConfig): Date | null {
	const start = zonedDateTimeToDate(event.buildStart, event.timezone);
	return start ? new Date(start.getTime() - 24 * 60 * 60 * 1000) : null;
}

export function isTeamChangesLocked(event: EventConfig, at = Date.now()): boolean {
	const lockAt = teamChangesLockAt(event);
	return event.lifecycle === 'progress' || Boolean(lockAt && at >= lockAt.getTime());
}

export function countTeamMembers(registrants: Registrant[], teamId: string): number {
	return registrants.filter((registrant) => registrant.teamId === teamId).length;
}
