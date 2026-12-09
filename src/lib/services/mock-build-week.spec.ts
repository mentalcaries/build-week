import { beforeEach, describe, expect, it } from 'vitest';
import { buildWeek, normalizeEmail, normalizeTeamName } from './mock-build-week.svelte.js';

describe('mock Build Week service', () => {
	beforeEach(() => buildWeek.reset());

	it('normalizes registration identity values', () => {
		expect(normalizeEmail('  MAY@Example.COM ')).toBe('may@example.com');
		expect(normalizeTeamName('  Byte   Me ')).toBe('byte me');
	});

	it('registers a solo builder without assigning a team', () => {
		const result = buildWeek.registerIndividual({
			name: 'Ada Lovelace',
			email: 'ada@example.com',
			entryType: 'solo'
		});

		expect(result.ok).toBe(true);
		const registrant = buildWeek.registrants.find((entry) => entry.email === 'ada@example.com');
		expect(registrant?.teamId).toBeNull();
		expect(registrant?.entryType).toBe('solo');
	});

	it('creates or reuses a team for an individual team registration', () => {
		const first = buildWeek.registerIndividual({
			name: 'Grace Hopper',
			email: 'grace@example.com',
			entryType: 'individual-team',
			teamName: 'Compiler Crew'
		});
		const second = buildWeek.registerIndividual({
			name: 'Alan Turing',
			email: 'alan@example.com',
			entryType: 'individual-team',
			teamName: 'compiler crew'
		});

		expect(first.ok).toBe(true);
		expect(second.ok).toBe(true);
		expect(first.teamId).toBe(second.teamId);
		expect(buildWeek.teams.filter((team) => team.name === 'Compiler Crew')).toHaveLength(1);
	});

	it('rejects duplicate registration emails case-insensitively', () => {
		buildWeek.registerIndividual({
			name: 'Maya',
			email: 'Maya@Example.com',
			entryType: 'solo'
		});
		const duplicate = buildWeek.registerIndividual({
			name: 'Another Maya',
			email: ' maya@example.COM ',
			entryType: 'solo'
		});

		expect(duplicate.ok).toBe(false);
		expect(duplicate.errors?.email).toContain('already registered');
	});

	it('registers a captain and teammates as one team', () => {
		const result = buildWeek.registerWholeTeam({
			teamName: 'Ship It',
			captain: { name: 'Katherine Johnson', email: 'katherine@example.com' },
			members: [
				{ name: 'Dorothy Vaughan', email: 'dorothy@example.com' },
				{ name: 'Mary Jackson', email: 'mary@example.com' }
			]
		});

		expect(result.ok).toBe(true);
		const team = buildWeek.teams.find((entry) => entry.id === result.teamId);
		const members = buildWeek.registrants.filter((entry) => entry.teamId === result.teamId);
		expect(team?.name).toBe('Ship It');
		expect(members).toHaveLength(3);
		expect(members.every((member) => member.source === 'team-captain')).toBe(true);
	});

	it('rejects every registration path while registration is closed', () => {
		buildWeek.setRegistrationOpen(false);

		const solo = buildWeek.registerIndividual({
			name: 'Closed Solo',
			email: 'closed.solo@example.com',
			entryType: 'solo'
		});
		const team = buildWeek.registerWholeTeam({
			teamName: 'Closed Team',
			captain: { name: 'Closed Captain', email: 'closed.captain@example.com' },
			members: []
		});

		expect(solo.ok).toBe(false);
		expect(team.ok).toBe(false);
		expect(solo.errors?.general).toContain('Registration is not open');
		expect(team.errors?.general).toContain('Registration is not open');
		expect(buildWeek.registrants.some((entry) => entry.email.includes('closed.'))).toBe(false);
	});

	it('reopens registration without changing the build lifecycle', () => {
		buildWeek.setPublicPreview('progress');
		expect(buildWeek.event.lifecycle).toBe('progress');
		expect(buildWeek.event.registrationState).toBe('closed');

		buildWeek.setRegistrationOpen(true);
		expect(buildWeek.event.lifecycle).toBe('progress');
		expect(buildWeek.event.registrationState).toBe('open');
	});

	it('validates duplicate emails inside a captain registration', () => {
		const result = buildWeek.registerWholeTeam({
			teamName: 'Duplicates',
			captain: { name: 'One', email: 'same@example.com' },
			members: [{ name: 'Two', email: 'same@example.com' }]
		});

		expect(result.ok).toBe(false);
		expect(result.errors?.['member-0.email']).toContain('unique');
	});

	it('scopes demo access to the matching registered team', () => {
		const access = buildWeek.requestDemoAccess('maya@example.com');
		expect(access.name).toBe('Maya Okonkwo');
		expect(access.teamId).toBe('team-byte-me');
		expect(buildWeek.demoAccess?.teamId).toBe('team-byte-me');

		const unassigned = buildWeek.requestDemoAccess('idris@example.com');
		expect(unassigned.name).toBe('Idris Bello');
		expect(unassigned.teamId).toBeNull();
	});

	it('assigns a solo registrant to a team', () => {
		const result = buildWeek.assignRegistrant('reg-idris', 'team-byte-me');
		expect(result.ok).toBe(true);
		expect(buildWeek.registrants.find((entry) => entry.id === 'reg-idris')?.teamId).toBe(
			'team-byte-me'
		);
	});

	it('locks a project after the first final submission', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			appUrl: 'https://example.com',
			repositories: ['https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});

		const first = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo');
		const second = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo');

		expect(first.ok).toBe(true);
		expect(second.ok).toBe(false);
		expect(buildWeek.submissions.filter((entry) => entry.teamId === 'team-byte-me')).toHaveLength(
			1
		);
	});

	it('keeps two teams’ final submissions independent', () => {
		const first = buildWeek.registerWholeTeam({
			teamName: 'First Team',
			captain: { name: 'First Captain', email: 'first@example.com' },
			members: []
		});
		const second = buildWeek.registerWholeTeam({
			teamName: 'Second Team',
			captain: { name: 'Second Captain', email: 'second@example.com' },
			members: []
		});

		for (const [teamId, suffix] of [
			[first.teamId, 'first'],
			[second.teamId, 'second']
		] as const) {
			buildWeek.saveDraft({
				teamId: teamId ?? '',
				appUrl: `https://${suffix}.example.com`,
				repositories: [`https://github.com/team/${suffix}`],
				about: 'A project',
				challenge: 'A challenge and its solution',
				videoUrl: `https://youtube.com/watch?v=${suffix}`
			});
			expect(buildWeek.submitProject(teamId ?? '', `${suffix} captain`).ok).toBe(true);
		}

		expect(buildWeek.submissions.filter((entry) => entry.teamId === first.teamId)).toHaveLength(1);
		expect(buildWeek.submissions.filter((entry) => entry.teamId === second.teamId)).toHaveLength(1);
	});

	it('blocks final submissions when the organiser closes submissions', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			appUrl: 'https://example.com',
			repositories: ['https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});
		buildWeek.setSubmissionsOpen(false);

		const result = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('closed');
	});

	it('does not send prototype messages with an empty body', () => {
		const result = buildWeek.sendMessage({
			recipient: 'Maya',
			target: 'maya@example.com',
			body: ' '
		});
		expect(result.ok).toBe(false);
		expect(result.errors?.body).toBeTruthy();
	});
});
