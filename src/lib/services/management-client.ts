import { invalidateAll } from '$app/navigation';
import type { ActionResult } from '#lib/types.js';
import type {
	AdminWorkspace,
	EventDetails,
	EventManagement,
	ManagementCommand,
	Registration,
	RegistrationCommand,
	RosterManagement,
	TeamRegistrationReceipt
} from './management.js';

async function post<T extends ActionResult>(
	url: string,
	input: ManagementCommand | RegistrationCommand
): Promise<T | ActionResult> {
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(input)
		});
		if (response.redirected) {
			window.location.assign(response.url);
			return { ok: false, message: 'Sign in again to continue.' };
		}
		const result = (await response.json()) as T;
		return result;
	} catch {
		return { ok: false, message: 'Could not save the change. Please try again.' };
	}
}

async function manage(command: ManagementCommand): Promise<ActionResult> {
	const result = await post('/admin/manage', command);
	if (result.ok) await invalidateAll();
	return result;
}

export function eventManagement(workspace: () => AdminWorkspace): EventManagement {
	return {
		get events() {
			return workspace().events;
		},
		get activeEventId() {
			return workspace().activeEvent?.id ?? '';
		},
		createEvent: (details) => manage({ kind: 'createEvent', details }),
		switchEvent: (eventId) => manage({ kind: 'switchEvent', eventId })
	};
}

export function saveEvent(eventId: string, details: EventDetails) {
	return manage({ kind: 'updateEvent', eventId, details });
}

export function setRegistrationOpen(eventId: string, open: boolean) {
	return manage({ kind: 'setRegistrationOpen', eventId, open });
}

export function publishEvent(eventId: string) {
	return manage({ kind: 'publishEvent', eventId });
}

export function useRegistrationSchedule(eventId: string) {
	return manage({ kind: 'useRegistrationSchedule', eventId });
}

export function rosterManagement(
	event: NonNullable<AdminWorkspace['activeEvent']>
): RosterManagement {
	const eventId = event.id;
	return {
		event: event.event,
		teams: event.teams,
		registrants: event.registrants,
		submissions: event.submissions,
		createTeam: (name) => manage({ kind: 'createTeam', eventId, name }),
		assignRegistrant: (registrantId, teamId) =>
			manage({ kind: 'assignRegistrant', eventId, registrantId, teamId }),
		unassignRegistrant: (registrantId) =>
			manage({ kind: 'unassignRegistrant', eventId, registrantId }),
		removeRegistrant: (registrantId) => manage({ kind: 'removeRegistrant', eventId, registrantId })
	};
}

export function registration(eventId: string): Registration {
	const url = '/register/entry';
	return {
		registerIndividual: (input) => post(url, { kind: 'individual', eventId, input }),
		registerWholeTeam: (input) =>
			post<TeamRegistrationReceipt>(url, { kind: 'wholeTeam', eventId, input })
	};
}
