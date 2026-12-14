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

	it('creates and consumes a single-use participant access link', () => {
		const request = buildWeek.requestParticipantLink('maya@example.com');
		expect(request.ok).toBe(true);
		expect(request.token).toBeTruthy();
		const link = request.token ? buildWeek.getParticipantAccessLink(request.token) : null;
		expect(link?.name).toBe('Maya Okonkwo');
		expect(link?.teamId).toBe('team-byte-me');
		expect(buildWeek.demoAccess).toBeNull();

		expect(buildWeek.redeemParticipantAccessLink(request.token ?? '').ok).toBe(true);
		expect(buildWeek.demoAccess?.teamId).toBe('team-byte-me');
		expect(buildWeek.redeemParticipantAccessLink(request.token ?? '').ok).toBe(false);
	});

	it('does not reveal or grant access for an unknown email', () => {
		const request = buildWeek.requestParticipantLink('unknown@example.com');
		expect(request.ok).toBe(true);
		expect(request.token).toBeUndefined();
		expect(buildWeek.demoAccess).toBeNull();
	});

	it('blocks public registration after teams enter the finalisation lock', () => {
		const start = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16);
		const end = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
		buildWeek.updateEvent({
			name: buildWeek.event.name,
			buildStart: start,
			buildEnd: end,
			timezone: buildWeek.event.timezone
		});

		const result = buildWeek.registerWholeTeam({
			teamName: 'Late Team',
			captain: { name: 'Late Captain', email: 'late@example.com' },
			members: [{ name: 'Late Teammate', email: 'late.teammate@example.com' }]
		});
		expect(result.ok).toBe(false);
		expect(result.errors?.general).toContain('finalised');
	});

	it('blocks joining a team that has already submitted', () => {
		const result = buildWeek.registerIndividual({
			name: 'Late Joiner',
			email: 'late.joiner@example.com',
			entryType: 'individual-team',
			teamName: 'Null Pointer'
		});
		expect(result.ok).toBe(false);
		expect(result.errors?.teamName).toContain('already submitted');
	});

	it('does not remove a registration from a submitted team', () => {
		const result = buildWeek.removeRegistrant('reg-tomas');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('already submitted');
	});

	it('allows a four-person team and blocks a fifth', () => {
		const allowed = buildWeek.registerWholeTeam({
			teamName: 'Four Up',
			captain: { name: 'Captain', email: 'captain.four@example.com' },
			members: [
				{ name: 'Two', email: 'two.four@example.com' },
				{ name: 'Three', email: 'three.four@example.com' },
				{ name: 'Four', email: 'four.four@example.com' }
			]
		});
		expect(allowed.ok).toBe(true);

		const blocked = buildWeek.registerWholeTeam({
			teamName: 'Five Up',
			captain: { name: 'Five Captain', email: 'captain.five@example.com' },
			members: [
				{ name: 'Two', email: 'two.five@example.com' },
				{ name: 'Three', email: 'three.five@example.com' },
				{ name: 'Four', email: 'four.five@example.com' },
				{ name: 'Five', email: 'five.five@example.com' }
			]
		});
		expect(blocked.ok).toBe(false);
		expect(blocked.errors?.general).toContain('at most four');
	});

	it('keeps solo registration available during the finalisation lock', () => {
		const start = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16);
		const end = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
		buildWeek.updateEvent({
			name: buildWeek.event.name,
			buildStart: start,
			buildEnd: end,
			timezone: buildWeek.event.timezone
		});

		const solo = buildWeek.registerIndividual({
			name: 'Locked Solo',
			email: 'locked.solo@example.com',
			entryType: 'solo'
		});
		const joining = buildWeek.registerIndividual({
			name: 'Locked Joiner',
			email: 'locked.joiner@example.com',
			entryType: 'individual-team',
			teamName: 'Byte Me'
		});

		expect(solo.ok).toBe(true);
		expect(joining.ok).toBe(false);
		expect(joining.errors?.general).toContain('finalised');
	});

	it('invalidates outstanding access links after a roster change', () => {
		const request = buildWeek.requestParticipantLink('idris@example.com');
		expect(request.token).toBeTruthy();

		expect(buildWeek.assignRegistrant('reg-idris', 'team-byte-me').ok).toBe(true);
		expect(buildWeek.redeemParticipantAccessLink(request.token ?? '').ok).toBe(false);
		expect(buildWeek.demoAccess).toBeNull();
	});

	it('adds to a self-organised team without an in-app permission step', () => {
		const allowed = buildWeek.assignRegistrant('reg-idris', 'team-orbit');
		expect(allowed.ok).toBe(true);
		expect(buildWeek.registrants.find((entry) => entry.id === 'reg-idris')?.teamId).toBe(
			'team-orbit'
		);
	});

	it('locks roster changes once the event is in progress', () => {
		buildWeek.setPublicPreview('progress');
		const result = buildWeek.assignRegistrant('reg-idris', 'team-byte-me');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('locked');
	});

	it('assigns a solo registrant to a consented team', () => {
		const result = buildWeek.assignRegistrant('reg-idris', 'team-byte-me');
		expect(result.ok).toBe(true);
		expect(buildWeek.registrants.find((entry) => entry.id === 'reg-idris')?.teamId).toBe(
			'team-byte-me'
		);
	});

	it('locks a project after the first final submission', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			projectName: 'Test Project',
			projectType: 'frontend-only',
			appUrl: 'https://example.com',
			backendUrl: '',
			repositories: ['https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});

		const first = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo', 'reg-maya');
		const second = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo', 'reg-maya');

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
			members: [{ name: 'First Teammate', email: 'first.teammate@example.com' }]
		});
		const second = buildWeek.registerWholeTeam({
			teamName: 'Second Team',
			captain: { name: 'Second Captain', email: 'second@example.com' },
			members: [{ name: 'Second Teammate', email: 'second.teammate@example.com' }]
		});

		for (const [teamId, suffix] of [
			[first.teamId, 'first'],
			[second.teamId, 'second']
		] as const) {
			buildWeek.saveDraft({
				teamId: teamId ?? '',
				projectName: 'Test Project',
				projectType: 'full-stack',
				appUrl: `https://${suffix}.example.com`,
				backendUrl: `https://api.${suffix}.example.com`,
				repositories: [`https://github.com/team/${suffix}`],
				about: 'A project',
				challenge: 'A challenge and its solution',
				videoUrl: `https://youtube.com/watch?v=${suffix}`
			});
			const captainId = buildWeek.teams.find((entry) => entry.id === teamId)?.captainId ?? '';
			expect(buildWeek.submitProject(teamId ?? '', `${suffix} captain`, captainId).ok).toBe(true);
		}

		expect(buildWeek.submissions.filter((entry) => entry.teamId === first.teamId)).toHaveLength(1);
		expect(buildWeek.submissions.filter((entry) => entry.teamId === second.teamId)).toHaveLength(1);
	});

	it('blocks final submissions when the organiser closes submissions', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			projectName: 'Test Project',
			projectType: 'frontend-only',
			appUrl: 'https://example.com',
			backendUrl: '',
			repositories: ['https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});
		buildWeek.setSubmissionsOpen(false);

		const result = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo', 'reg-maya');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('closed');
	});

	it('rejects a final submission after the submitting member has moved teams', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			projectName: 'Test Project',
			projectType: 'frontend-only',
			appUrl: 'https://example.com',
			backendUrl: '',
			repositories: ['https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});
		expect(buildWeek.assignRegistrant('reg-maya', 'team-orbit').ok).toBe(true);

		const result = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo', 'reg-maya');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('assignment changed');
	});

	it('rejects duplicate repository URLs at final submission', () => {
		buildWeek.saveDraft({
			teamId: 'team-byte-me',
			projectName: 'Test Project',
			projectType: 'frontend-only',
			appUrl: 'https://example.com',
			backendUrl: '',
			repositories: ['https://github.com/team/project', 'https://github.com/team/project'],
			about: 'A project',
			challenge: 'A challenge and its solution',
			videoUrl: 'https://youtube.com/watch?v=abc'
		});

		const result = buildWeek.submitProject('team-byte-me', 'Maya Okonkwo', 'reg-maya');
		expect(result.ok).toBe(false);
		expect(result.message).toContain('only be listed once');
	});

	it('releases results only after every active judge has submitted', () => {
		const blocked = buildWeek.releaseResults();
		expect(blocked.ok).toBe(false);
		expect(blocked.message).toContain('missing');

		const result = buildWeek.saveReview(
			'judge-demo',
			'submission-null-pointer',
			{
				scores: {
					creativity: 20,
					functionality: 20,
					engineering: 20,
					uiUx: 10,
					frontendDeployment: 10,
					backendDeployment: 10
				},
				slopPenalty: 0,
				feedback: {
					strengths: 'Clear product.',
					improvements: 'Add tests.',
					overall: 'Good work.'
				}
			},
			true
		);
		expect(result.ok).toBe(true);
		expect(buildWeek.releaseResults().ok).toBe(true);
		expect(buildWeek.resultRelease?.entries).toHaveLength(1);
		expect(buildWeek.emailSends.some((send) => send.trigger === 'feedback-released')).toBe(false);
		expect(buildWeek.event.submissionsOpen).toBe(false);
	});

	function releaseWithCompleteReviews() {
		const result = buildWeek.saveReview(
			'judge-demo',
			'submission-null-pointer',
			{
				scores: {
					creativity: 20,
					functionality: 20,
					engineering: 20,
					uiUx: 10,
					frontendDeployment: 10,
					backendDeployment: 10
				},
				slopPenalty: 0,
				feedback: {
					strengths: 'Clear product.',
					improvements: 'Add tests.',
					overall: 'Good work.'
				}
			},
			true
		);
		expect(result.ok).toBe(true);
		expect(buildWeek.releaseResults().ok).toBe(true);
	}

	it('records normalised ranks, first place, participants, links, and per-team emails on demand', () => {
		releaseWithCompleteReviews();

		const release = buildWeek.resultRelease;
		const entry = release?.entries[0];
		expect(entry?.projectName).toBe('Issue Tracker');
		expect(entry?.projectType).toBe('full-stack');
		expect(entry?.averageScore).toBe(98);
		expect(entry?.normalizedScore).toBe(81.67);
		expect(entry?.rank).toBe(1);
		expect(entry?.awards).toHaveLength(1);
		expect(entry?.awards[0]).toMatchObject({
			kind: 'first-place',
			joint: false,
			publicConsent: false
		});
		expect(release?.awards).toHaveLength(1);
		expect(release?.participants.map((participant) => participant.name).sort()).toEqual([
			'Owen Clarke',
			'Tomás Rivera'
		]);
		expect(release?.participants.every((participant) => participant.award === 'first-place')).toBe(
			true
		);
		expect(release?.publicWinners).toBe(false);

		const link = buildWeek.resultAccessLinks[0];
		expect(link.token).toMatch(/^res_[a-z0-9]+$/);
		const days =
			(new Date(link.expiresAt).getTime() - new Date(link.createdAt).getTime()) /
			(24 * 60 * 60 * 1000);
		expect(Math.round(days)).toBe(90);

		expect(buildWeek.emailSends.some((send) => send.trigger === 'feedback-released')).toBe(false);
		expect(buildWeek.sendResultsEmail(link.teamId).ok).toBe(false);
		expect(buildWeek.setAudienceChoice(link.teamId).ok).toBe(true);
		expect(buildWeek.sendResultsEmail(link.teamId).ok).toBe(true);

		const send = buildWeek.emailSends.find((entry) => entry.trigger === 'feedback-released');
		expect(send?.teamId).toBe('team-null-pointer');
		expect(send?.deliveries).toHaveLength(2);
		expect(send?.deliveries[0].link).toContain(`/results/${link.token}`);
	});

	it('records audience choice and issues one combined team certificate', () => {
		releaseWithCompleteReviews();
		expect(buildWeek.setAudienceChoice('team-null-pointer').ok).toBe(true);
		expect(
			buildWeek.resultRelease?.participants.every(
				(participant) => participant.award === 'first-place+audience-choice'
			)
		).toBe(true);

		expect(buildWeek.issueCertificates().ok).toBe(true);
		expect(buildWeek.certificates).toHaveLength(1);
		expect(buildWeek.certificates[0].awardKind).toBe('first-place+audience-choice');
		expect(buildWeek.certificates[0].members).toHaveLength(2);
		expect(buildWeek.certificates[0].projectName).toBe('Issue Tracker');
		expect(buildWeek.certificates[0].reference).toMatch(/^BW27-1ST-[0-9A-F]{6}$/);

		expect(buildWeek.issueCertificates().ok).toBe(true);
		expect(buildWeek.certificates).toHaveLength(1);
	});

	it('shows only organiser-approved teams in the public winners release', () => {
		releaseWithCompleteReviews();
		expect(buildWeek.resultRelease?.publicWinners).toBe(false);
		expect(buildWeek.setPublicShowcaseConsent('team-null-pointer', true).ok).toBe(true);
		expect(buildWeek.resultRelease?.publicWinners).toBe(true);
		expect(buildWeek.setPublicShowcaseConsent('team-null-pointer', false).ok).toBe(true);
		expect(buildWeek.resultRelease?.publicWinners).toBe(false);
	});

	it('expires and revokes result links and revokes certificates', () => {
		releaseWithCompleteReviews();
		const link = buildWeek.resultAccessLinks[0];
		expect(buildWeek.resolveTeamResult(link.token).state).toBe('ok');

		buildWeek.resultAccessLinks = buildWeek.resultAccessLinks.map((entry) =>
			entry.id === link.id
				? { ...entry, expiresAt: new Date(Date.now() - 1000).toISOString() }
				: entry
		);
		expect(buildWeek.resolveTeamResult(link.token).state).toBe('expired');

		const freshLink = buildWeek.resultAccessLinks[0];
		expect(buildWeek.revokeResultLink(freshLink.id).ok).toBe(true);
		expect(buildWeek.resolveTeamResult(link.token).state).toBe('revoked');

		expect(buildWeek.issueCertificates().ok).toBe(true);
		const certificate = buildWeek.certificates[0];
		expect(buildWeek.revokeCertificate(certificate.id).ok).toBe(true);
		expect(buildWeek.certificates[0].status).toBe('revoked');
	});

	it('completes an approved event and still allows results emails to be resent', () => {
		releaseWithCompleteReviews();
		const link = buildWeek.resultAccessLinks[0];
		expect(buildWeek.setAudienceChoice(link.teamId).ok).toBe(true);

		expect(buildWeek.markEventComplete().ok).toBe(true);
		expect(buildWeek.event.completedAt).not.toBeNull();
		expect(buildWeek.event.registrationState).toBe('closed');
		expect(buildWeek.switchEvent('event-winter-2026').ok).toBe(false);
		expect(
			buildWeek.registerIndividual({
				name: 'New Person',
				email: 'new@example.com',
				entryType: 'solo'
			}).ok
		).toBe(false);
		expect(buildWeek.sendResultsEmail(link.teamId).ok).toBe(true);
	});

	it('renders an archived results email with that event’s team and project', () => {
		const result = buildWeek.sendResultsEmail('hist-team-lumen', 'event-winter-2026');
		expect(result.ok).toBe(true);
		const winter = buildWeek.events.find((workspace) => workspace.id === 'event-winter-2026');
		const send = winter?.emailSends.find((entry) => entry.trigger === 'feedback-released');
		expect(send?.body).toContain('Pocket Garden');
		expect(send?.body).toContain('Lumen');
		expect(send?.body).toContain('/results/');
	});

	it('aggregates participant history across events', () => {
		const profiles = buildWeek.historicalParticipants();
		const maya = profiles.find((profile) => profile.email === 'maya@example.com');
		expect(maya?.events).toHaveLength(2);
		expect(maya?.events.map((entry) => entry.eventName)).toContain(
			'Build Week — Winter Build 2026'
		);
		const winter = maya?.events.find((entry) => entry.eventName.includes('Winter'));
		expect(winter).toMatchObject({
			teamName: 'Lumen',
			projectName: 'Pocket Garden',
			status: 'submitted'
		});
		expect(winter?.awards).toContain('First place');
	});

	it('groups approved public winners by event', () => {
		const events = buildWeek.publicWinnerEvents();
		const winter = events.find((entry) => entry.eventName.includes('Winter'));
		expect(winter?.winners.map((winner) => winner.teamName).sort()).toEqual(['Atlas', 'Lumen']);
		expect(winter?.winners.flatMap((winner) => winner.labels)).toEqual(
			expect.arrayContaining(['First place', 'Audience choice'])
		);
	});

	it('renders email merge fields separately for every recipient', () => {
		const result = buildWeek.recordEmailSend({
			templateId: 'template-registration',
			audience: { kind: 'all' }
		});
		expect(result.ok).toBe(true);
		const send = buildWeek.emailSends[0];
		expect(send.deliveries).toHaveLength(buildWeek.registrants.length);
		expect(send.deliveries[0].body).toContain(buildWeek.registrants[0].name);
		expect(send.deliveries[1].body).toContain(buildWeek.registrants[1].name);
		expect(send.deliveries[0].body).not.toBe(send.deliveries[1].body);
	});

	it('rejects unknown merge variables in email templates', () => {
		const result = buildWeek.saveEmailTemplate({
			name: 'Bad template',
			category: 'custom',
			subject: 'Hello',
			body: 'Hi {{participant.unknown}}'
		});
		expect(result.ok).toBe(false);
		expect(result.errors?.body).toContain('Unknown merge variable');
	});
});
