import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import { currentRules } from '#lib/content/rules.js';
import type {
	AdminWorkspace,
	ManagementCommand,
	ManagementEvent
} from '#lib/services/management.js';
import type { ActionResult, EventConfig, ParticipantProfile } from '#lib/types.js';
import {
	EVENT_TIME_ZONE,
	eventDateInput,
	formatEventDate,
	zonedDateTimeToDate
} from '#lib/utils/format.js';
import { normalizeTeamName } from '#lib/utils/roster.js';
import type { Database } from './db/client.js';
import { events } from './db/schema/events.js';
import type { EventDateInput } from './management-input.js';

export const SELECTED_EVENT_COOKIE = 'bw-organiser-event';

export type EventRow = typeof events.$inferSelect;

type EventSettings = Pick<
	EventRow,
	| 'name'
	| 'buildStart'
	| 'buildEnd'
	| 'timezone'
	| 'registrationState'
	| 'rulesVersion'
	| 'publishedAt'
	| 'registrationOpensAt'
>;

export function eventConfig(row: EventSettings, now = Date.now()): EventConfig {
	const { name, buildStart, buildEnd, timezone, registrationState, rulesVersion } = row;
	const kickoff = zonedDateTimeToDate(buildStart, timezone);
	const started = kickoff !== null && kickoff.getTime() <= now;
	const opensAt = row.registrationOpensAt?.getTime() ?? Infinity;
	let effectiveState = registrationState;
	if (started || registrationState === 'closed') effectiveState = 'closed';
	else if (!row.publishedAt || !kickoff) effectiveState = 'not_open';
	else if (now >= opensAt) effectiveState = 'open';
	return {
		name,
		buildStart,
		buildEnd,
		timezone,
		lifecycle: started ? 'progress' : 'upcoming',
		registrationState: effectiveState,
		rulesVersion,
		submissionsOpen: false,
		completedAt: null
	};
}

/** Show open registration first, then a build in progress, then the next announcement. */
export function selectPublicEvent(rows: (EventSettings & { id: string })[], now: number) {
	const candidates = rows.map((row) => ({ row, event: eventConfig(row, now) }));
	return (
		candidates.find(({ event }) => event.registrationState === 'open') ??
		candidates.find(({ event }) => {
			if (event.lifecycle !== 'progress') return false;
			const end = zonedDateTimeToDate(event.buildEnd, event.timezone);
			return end !== null && now < end.getTime();
		}) ??
		candidates[0]
	);
}

function registrationWindow(row: EventSettings, now: number): string | null {
	if (!row.publishedAt || row.registrationState === 'closed') return null;
	const kickoff = zonedDateTimeToDate(row.buildStart, row.timezone);
	if (!kickoff) return null;
	const scheduled = row.registrationOpensAt?.getTime() ?? Infinity;
	const opens = row.registrationState === 'open' ? now : Math.max(now, scheduled);
	if (opens >= kickoff.getTime()) return null;
	return `[${new Date(opens).toISOString()},${kickoff.toISOString()})`;
}

function resolveEventDates(
	details: EventDateInput,
	previous?: EventSettings
):
	| {
			dates: Pick<
				EventRow,
				'name' | 'buildStart' | 'buildEnd' | 'timezone' | 'registrationOpensAt'
			>;
			errors?: never;
	  }
	| { dates?: never; errors: Record<string, string> } {
	const eventDate = (value: string, prior?: string) => {
		// An unchanged date can be the second occurrence of a fall-back hour.
		if (previous && prior && eventDateInput(prior, previous.timezone) === value) {
			return zonedDateTimeToDate(prior, previous.timezone);
		}
		return zonedDateTimeToDate(value, EVENT_TIME_ZONE);
	};
	const start = eventDate(details.buildStart, previous?.buildStart);
	const end = eventDate(details.buildEnd, previous?.buildEnd);
	const previousOpening = previous?.registrationOpensAt?.toISOString();
	const registrationOpens =
		details.registrationOpens ?? eventDateInput(previousOpening ?? '', EVENT_TIME_ZONE);
	const opens = registrationOpens ? eventDate(registrationOpens, previousOpening) : null;
	if (!start) return { errors: { buildStart: 'Choose a valid start time in New York.' } };
	if (!end || start >= end) {
		return { errors: { buildEnd: 'Choose an end time after the build starts.' } };
	}
	if (registrationOpens && (!opens || opens >= start)) {
		return { errors: { registrationOpens: 'Choose a valid time before the build starts.' } };
	}
	return {
		dates: {
			name: details.name,
			buildStart: start.toISOString(),
			buildEnd: end.toISOString(),
			timezone: EVENT_TIME_ZONE,
			registrationOpensAt: opens
		}
	};
}

function participantProfiles(workspaces: ManagementEvent[]): ParticipantProfile[] {
	const profiles = new Map<string, ParticipantProfile>();
	for (const { id, event, teams, registrants } of workspaces) {
		const start = formatEventDate(event.buildStart, event.timezone);
		const end = formatEventDate(event.buildEnd, event.timezone);
		const teamNames = new Map(teams.map((team) => [team.id, team.name]));
		for (const { name, email, teamId } of registrants) {
			const profile = profiles.get(email) ?? { name, email, events: [] };
			profile.events.push({
				eventId: id,
				eventName: event.name,
				eventStart: event.buildStart,
				eventDates: start === end ? start : `${start} – ${end}`,
				teamId,
				teamName: teamId ? (teamNames.get(teamId) ?? null) : null,
				projectName: null,
				status: teamId ? 'teamed' : 'registered',
				awards: []
			});
			profiles.set(email, profile);
		}
	}
	return [...profiles.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function loadWorkspace(
	db: Database,
	selectedId?: string,
	includeProfiles = false
): Promise<AdminWorkspace> {
	const rows = await db.select().from(events).orderBy(desc(events.buildStart), events.id);
	const now = Date.now();
	const workspaces: ManagementEvent[] = rows.map((row) => ({
		id: row.id,
		event: eventConfig(row, now),
		schedule: {
			published: Boolean(row.publishedAt),
			opensAt: row.registrationOpensAt?.toISOString() ?? null,
			mode: row.registrationState
		},
		completedAt: null,
		teams: row.teams,
		registrants: row.registrants,
		submissions: [],
		reviews: []
	}));
	const activeEvent = workspaces.find(({ id }) => id === selectedId) ?? workspaces[0] ?? null;
	return {
		events: workspaces,
		activeEvent,
		profiles: includeProfiles ? participantProfiles(workspaces) : []
	};
}

export async function loadPublicEvent(db: Database, onlyOpen = false) {
	const now = Date.now();
	const instant = sql`${new Date(now).toISOString()}::timestamptz`;
	const accepting = sql`${events.registrationWindow} @> ${instant}`;
	const query = db
		.select({
			id: events.id,
			name: events.name,
			buildStart: events.buildStart,
			buildEnd: events.buildEnd,
			timezone: events.timezone,
			registrationState: events.registrationState,
			registrationOpensAt: events.registrationOpensAt,
			publishedAt: events.publishedAt,
			rulesVersion: events.rulesVersion
		})
		.from(events)
		.where(and(isNotNull(events.publishedAt), onlyOpen ? accepting : undefined))
		.orderBy(
			sql`coalesce(${accepting}, false) desc`,
			sql`case when lower(${events.registrationWindow}) > ${instant}
				then lower(${events.registrationWindow}) end asc nulls last`,
			desc(events.publishedAt),
			events.id
		);
	const candidates = await (onlyOpen ? query.limit(1) : query);
	const selected = selectPublicEvent(candidates, now);
	if (!selected) return null;
	const { row, event } = selected;
	if (onlyOpen && event.registrationState !== 'open') return null;
	return {
		id: row.id,
		event,
		now,
		opensAt:
			event.registrationState === 'not_open'
				? (row.registrationOpensAt?.toISOString() ?? null)
				: null
	};
}

export type EventPatch = Partial<Omit<EventRow, 'id' | 'revision'>>;
type EventChange<T extends ActionResult> =
	{ patch: EventPatch; result: T } | { patch?: undefined; result: ActionResult };

/**
 * A Neon HTTP request can't hold a row lock across a read and a write. Check
 * the revision on the update and retry validation against the new row so
 * concurrent registrations can't overfill a team or bypass a closure.
 */
export async function changeEvent<T extends ActionResult>(
	db: Database,
	id: string,
	change: (row: EventRow, now: number) => EventChange<T>,
	options?: { requireOpenRegistration: boolean }
): Promise<T | ActionResult> {
	for (let attempt = 0; attempt < 8; attempt++) {
		const [row] = await db.select().from(events).where(eq(events.id, id));
		if (!row) return { ok: false, message: 'Event not found.' };
		const { patch, result } = change(row, Date.now());
		if (!patch) return result;
		const [saved] = await db
			.update(events)
			.set({ ...patch, revision: sql`${events.revision} + 1` })
			.where(
				and(
					eq(events.id, id),
					eq(events.revision, row.revision),
					options?.requireOpenRegistration
						? sql`${events.registrationWindow} @> statement_timestamp()`
						: undefined
				)
			)
			.returning({ id: events.id });
		if (saved) return result;
	}
	return { ok: false, message: 'The event changed while you were editing. Please try again.' };
}

export function postgresConstraint(error: unknown, name: string): boolean {
	for (let cause = error; cause && typeof cause === 'object';) {
		if (
			'code' in cause &&
			(cause.code === '23505' || cause.code === '23P01') &&
			'constraint' in cause
		) {
			return cause.constraint === name;
		}
		cause = 'cause' in cause && cause.cause !== cause ? cause.cause : null;
	}
	return false;
}

type EventCommand = Extract<
	ManagementCommand,
	{
		kind:
			| 'createEvent'
			| 'switchEvent'
			| 'updateEvent'
			| 'setRegistrationOpen'
			| 'publishEvent'
			| 'useRegistrationSchedule';
	}
>;

export async function manageEvent(
	db: Database,
	command: EventCommand
): Promise<ActionResult & { selectedId?: string }> {
	try {
		switch (command.kind) {
			case 'createEvent': {
				const { dates, errors } = resolveEventDates(command.details);
				if (!dates) return { ok: false, errors };
				const [created] = await db
					.insert(events)
					.values({
						...dates,
						nameKey: normalizeTeamName(command.details.name),
						rulesVersion: currentRules.version
					})
					.returning({ id: events.id });
				return { ok: true, message: 'Event created.', selectedId: created.id };
			}
			case 'switchEvent': {
				const [row] = await db
					.select({ id: events.id })
					.from(events)
					.where(eq(events.id, command.eventId));
				return row ? { ok: true, selectedId: row.id } : { ok: false, message: 'Event not found.' };
			}
			case 'updateEvent':
				return await changeEvent<ActionResult>(db, command.eventId, (row, now) => {
					const { dates, errors } = resolveEventDates(command.details, row);
					if (!dates) return { result: { ok: false, errors } };
					return {
						patch: {
							...dates,
							nameKey: normalizeTeamName(dates.name),
							registrationWindow: registrationWindow({ ...row, ...dates }, now)
						},
						result: { ok: true, message: 'Event dates saved.' }
					};
				});
			case 'publishEvent':
				return await changeEvent(db, command.eventId, (row, now) => {
					if (row.publishedAt) return { result: { ok: true, message: 'Event is already public.' } };
					const publishedAt = new Date(now).toISOString();
					return {
						patch: {
							publishedAt,
							registrationWindow: registrationWindow({ ...row, publishedAt }, now)
						},
						result: { ok: true, message: 'Event published.' }
					};
				});
			case 'useRegistrationSchedule':
			case 'setRegistrationOpen':
				return await changeEvent<ActionResult>(db, command.eventId, (row, now) => {
					if (!row.publishedAt) {
						return {
							result: { ok: false, message: 'Publish the event before opening registration.' }
						};
					}
					const registrationState =
						command.kind === 'useRegistrationSchedule'
							? 'not_open'
							: command.open
								? 'open'
								: 'closed';
					const config = { ...row, registrationState } satisfies EventSettings;
					const window = registrationWindow(config, now);
					if (registrationState === 'open' && !window) {
						return { result: { ok: false, message: 'Registration can’t open after kickoff.' } };
					}
					const message = {
						open: 'Registration is now open.',
						closed: 'Registration closed. Existing registrations and teams were kept.',
						not_open: 'Registration is following the event schedule.'
					}[registrationState];
					return {
						patch: { registrationState, registrationWindow: window },
						result: { ok: true, message }
					};
				});
		}
	} catch (cause) {
		if (postgresConstraint(cause, 'events_name_key_unique')) {
			return { ok: false, errors: { name: 'An event with that name already exists.' } };
		}
		if (postgresConstraint(cause, 'events_registration_windows_disjoint')) {
			return {
				ok: false,
				message:
					'Registration overlaps another event. Change the dates or close registration for the other event first.'
			};
		}
		throw cause;
	}
}
