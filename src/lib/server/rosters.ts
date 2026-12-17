import type {
	ManagementCommand,
	RegistrationCommand,
	TeamRegistrationReceipt
} from '#lib/services/management.js';
import type { ActionResult, Registrant, Team, TeamMemberInput, TeamOrigin } from '#lib/types.js';
import {
	countTeamMembers,
	isTeamChangesLocked,
	isValidEmail,
	normalizeEmail,
	normalizeTeamName,
	teamCode
} from '#lib/utils/roster.js';
import type { Database } from './db/client.js';
import { changeEvent, eventConfig, type EventRow } from './events.js';

const TEAM_LIMIT = 4;

function newTeam(row: EventRow, label: string, origin: TeamOrigin, now: number): Team {
	const baseCode = teamCode(label);
	let code = baseCode;
	let suffix = 2;
	while (row.teams.some((team) => team.code === code)) code = `${baseCode}-${suffix++}`;
	return {
		id: crypto.randomUUID(),
		name: label.trim(),
		code,
		origin,
		captainId: null,
		maxMembers: TEAM_LIMIT,
		consentStatus: origin === 'organiser' ? 'not_required' : 'pending',
		createdAt: new Date(now).toISOString()
	};
}

function findTeam(row: EventRow, name: string): Team | undefined {
	const key = normalizeTeamName(name);
	return row.teams.find((team) => normalizeTeamName(team.name) === key);
}

export async function register(
	db: Database,
	command: RegistrationCommand
): Promise<TeamRegistrationReceipt> {
	return changeEvent<TeamRegistrationReceipt>(
		db,
		command.eventId,
		(row, now) => {
			const event = eventConfig(row, now);
			if (event.registrationState !== 'open') {
				return { result: { ok: false, message: 'Registration is closed for this event.' } };
			}
			const wholeTeam = command.kind === 'wholeTeam';
			const input = command.input;
			const teamEntry =
				command.kind === 'wholeTeam' || command.input.entryType === 'individual-team';
			if (teamEntry && isTeamChangesLocked(event, now)) {
				return {
					result: { ok: false, message: 'Team registrations close 24 hours before kickoff.' }
				};
			}

			const errors: Record<string, string> = {};
			const teamName = teamEntry ? (input.teamName ?? '').trim() : '';
			if (teamEntry && !teamName) errors.teamName = 'Enter a team name.';
			const existingTeam = teamName ? findTeam(row, teamName) : undefined;
			if (existingTeam && wholeTeam) errors.teamName = 'That team name is already registered.';
			if (
				existingTeam &&
				!wholeTeam &&
				countTeamMembers(row.registrants, existingTeam.id) >= existingTeam.maxMembers
			) {
				errors.teamName = `${existingTeam.name} is already at the ${existingTeam.maxMembers}-person limit.`;
			}

			const members: TeamMemberInput[] =
				command.kind === 'wholeTeam'
					? [command.input.captain, ...command.input.members]
					: [command.input];
			const seen = new Set<string>();
			const registered = new Set(row.registrants.map(({ email }) => email));
			for (const [index, member] of members.entries()) {
				const field = wholeTeam ? (index === 0 ? 'captain.' : `member-${index - 1}.`) : '';
				const email = normalizeEmail(member.email);
				if (!member.name.trim()) errors[`${field}name`] = 'Enter a name.';
				if (!isValidEmail(email)) errors[`${field}email`] = 'Enter a valid email address.';
				else if (seen.has(email)) errors[`${field}email`] = 'Each teammate needs a unique email.';
				else if (registered.has(email))
					errors[`${field}email`] = 'This email is already registered for this event.';
				seen.add(email);
			}
			if (Object.keys(errors).length) return { result: { ok: false, errors } };

			const team =
				existingTeam ?? (teamEntry ? newTeam(row, teamName, 'self-organised', now) : null);
			const registrants = members.map<Registrant>(({ name, email }, index) => ({
				id: crypto.randomUUID(),
				name: name.trim(),
				email: normalizeEmail(email),
				entryType: wholeTeam ? 'team-member' : teamEntry ? 'individual-team' : 'solo',
				source: wholeTeam ? 'team-captain' : 'individual',
				teamId: team?.id ?? null,
				registeredAt: new Date(now + index).toISOString()
			}));
			const teams = existingTeam || !team ? row.teams : [...row.teams, team];
			return {
				patch: {
					teams: teams.map((entry) =>
						entry.id === team?.id && !entry.captainId
							? { ...entry, captainId: registrants[0].id }
							: entry
					),
					registrants: [...row.registrants, ...registrants]
				},
				result: {
					ok: true,
					teamId: team?.id,
					teamName: team?.name,
					teamCode: wholeTeam ? team?.code : undefined,
					members: wholeTeam ? registrants.map(({ name, email }) => ({ name, email })) : undefined
				}
			};
		},
		{ requireOpenRegistration: true }
	);
}

type RosterCommand = Extract<
	ManagementCommand,
	{ kind: 'createTeam' | 'assignRegistrant' | 'unassignRegistrant' | 'removeRegistrant' }
>;

export async function manageRoster(db: Database, command: RosterCommand): Promise<ActionResult> {
	return changeEvent<ActionResult>(db, command.eventId, (row, now) => {
		if (isTeamChangesLocked(eventConfig(row, now), now)) {
			return { result: { ok: false, message: 'Roster changes close 24 hours before kickoff.' } };
		}
		if (command.kind === 'createTeam') {
			if (findTeam(row, command.name)) {
				return { result: { ok: false, errors: { name: 'A team with that name already exists.' } } };
			}
			const team = newTeam(row, command.name, 'organiser', now);
			return {
				patch: { teams: [...row.teams, team] },
				result: { ok: true, message: `${team.name} created.` }
			};
		}

		const registrant = row.registrants.find(({ id }) => id === command.registrantId);
		if (!registrant) return { result: { ok: false, message: 'Registrant not found.' } };
		const targetId = command.kind === 'assignRegistrant' ? command.teamId : null;
		const target = targetId ? row.teams.find(({ id }) => id === targetId) : undefined;
		if (targetId && !target) return { result: { ok: false, message: 'Team not found.' } };
		if (target && target.id === registrant.teamId) {
			return { result: { ok: true, message: `${registrant.name} is already in ${target.name}.` } };
		}
		if (target && countTeamMembers(row.registrants, target.id) >= target.maxMembers) {
			return { result: { ok: false, message: `${target.name} is full.` } };
		}
		const removed = command.kind === 'removeRegistrant';
		const registrants = removed
			? row.registrants.filter(({ id }) => id !== registrant.id)
			: row.registrants.map((entry) =>
					entry.id === registrant.id
						? {
								...entry,
								teamId: targetId,
								entryType: targetId ? ('team-member' as const) : ('solo' as const)
							}
						: entry
				);
		const teams = row.teams.map((team) => {
			if (team.id === registrant.teamId && team.captainId === registrant.id) {
				return {
					...team,
					captainId: registrants.find(({ teamId }) => teamId === team.id)?.id ?? null
				};
			}
			if (team.id === targetId && !team.captainId) return { ...team, captainId: registrant.id };
			return team;
		});
		let message = `${registrant.name} returned to the team-matching pool.`;
		if (target) message = `${registrant.name} assigned to ${target.name}.`;
		if (removed) message = `${registrant.name} removed from the registration list.`;
		return { patch: { teams, registrants }, result: { ok: true, message } };
	});
}
