import { browser } from '$app/env';
import { DEMO_TEAM_ID, DEMO_TEAM_MEMBER, seedData } from '#lib/mock/data.js';
import type {
	ActionResult,
	BuildWeekData,
	DemoAccess,
	EventConfig,
	IndividualRegistrationInput,
	Message,
	PublicEventState,
	RegistrationResult,
	SubmissionDraft,
	Team,
	WholeTeamRegistrationInput
} from '#lib/types.js';
import type { BuildWeekService } from './contracts';

const STORAGE_KEY = 'build-week-prototype-v1';

function cloneSeed(): BuildWeekData {
	return structuredClone(seedData);
}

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

function id(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

class MockBuildWeekService implements BuildWeekService {
	event = $state<EventConfig>(cloneSeed().event);
	teams = $state(cloneSeed().teams);
	registrants = $state(cloneSeed().registrants);
	submissions = $state(cloneSeed().submissions);
	drafts = $state(cloneSeed().drafts);
	messages = $state(cloneSeed().messages);
	adminSession = $state(cloneSeed().adminSession);
	demoAccess = $state<DemoAccess | null>(cloneSeed().demoAccess);
	initialized = $state(false);

	private applyStored(parsed: Partial<BuildWeekData>): void {
		if (parsed.event) {
			const legacy = parsed.event as Partial<EventConfig> & { publicState?: string };
			const lifecycle =
				legacy.lifecycle ??
				(legacy.publicState === 'progress'
					? 'progress'
					: legacy.publicState === 'tba'
						? 'tba'
						: 'upcoming');
			const registrationState =
				legacy.registrationState ??
				(legacy.publicState === 'open'
					? 'open'
					: legacy.publicState === 'closed'
						? 'closed'
						: 'not_open');

			this.event = {
				...seedData.event,
				...legacy,
				lifecycle,
				registrationState
			};
		}
		if (Array.isArray(parsed.teams)) this.teams = parsed.teams;
		if (Array.isArray(parsed.registrants)) this.registrants = parsed.registrants;
		if (Array.isArray(parsed.submissions)) this.submissions = parsed.submissions;
		if (Array.isArray(parsed.drafts)) this.drafts = parsed.drafts;
		if (Array.isArray(parsed.messages)) this.messages = parsed.messages;
		if (parsed.adminSession !== undefined) this.adminSession = parsed.adminSession;
		if (parsed.demoAccess !== undefined) this.demoAccess = parsed.demoAccess;
	}

	initialize(): void {
		if (!browser || this.initialized) return;
		this.syncFromStorage();
		this.initialized = true;
	}

	/** Rehydrate the prototype state after a change made in another tab. */
	syncFromStorage(): void {
		if (!browser) return;

		try {
			const stored = localStorage.getItem(STORAGE_KEY);
			if (!stored) return;
			this.applyStored(JSON.parse(stored) as Partial<BuildWeekData>);
		} catch {
			// A corrupt prototype snapshot should not take down the UI.
		}
	}

	private persist(): void {
		if (!browser) return;

		const data: BuildWeekData = {
			event: this.event,
			teams: this.teams,
			registrants: this.registrants,
			submissions: this.submissions,
			drafts: this.drafts,
			messages: this.messages,
			adminSession: this.adminSession,
			demoAccess: this.demoAccess
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	}

	reset(): void {
		const fresh = cloneSeed();
		this.event = fresh.event;
		this.teams = fresh.teams;
		this.registrants = fresh.registrants;
		this.submissions = fresh.submissions;
		this.drafts = fresh.drafts;
		this.messages = fresh.messages;
		this.adminSession = null;
		this.demoAccess = null;
		this.persist();
	}

	/** Apply a visual state preset while keeping lifecycle and gate explicit. */
	setPublicPreview(state: PublicEventState): void {
		this.syncFromStorage();
		const presets: Record<
			PublicEventState,
			Pick<EventConfig, 'lifecycle' | 'registrationState'>
		> = {
			open: { lifecycle: 'upcoming', registrationState: 'open' },
			upcoming: { lifecycle: 'upcoming', registrationState: 'not_open' },
			progress: { lifecycle: 'progress', registrationState: 'closed' },
			tba: { lifecycle: 'tba', registrationState: 'not_open' }
		};
		this.event = { ...this.event, ...presets[state] };
		this.persist();
	}

	updateEvent(values: Pick<EventConfig, 'name' | 'buildStart' | 'buildEnd' | 'timezone'>): void {
		this.syncFromStorage();
		this.event = { ...this.event, ...values };
		this.persist();
	}

	setRegistrationOpen(open: boolean): void {
		this.syncFromStorage();
		this.event = { ...this.event, registrationState: open ? 'open' : 'closed' };
		this.persist();
	}

	setSubmissionsOpen(open: boolean): void {
		this.syncFromStorage();
		this.event = { ...this.event, submissionsOpen: open };
		this.persist();
	}

	private registrationGateError(): RegistrationResult | null {
		if (this.event.registrationState === 'open') return null;
		return {
			ok: false,
			errors: { general: 'Registration is not open for this event.' }
		};
	}

	private teamNameAvailable(name: string): boolean {
		const normalized = normalizeTeamName(name);
		return !this.teams.some((team) => normalizeTeamName(team.name) === normalized);
	}

	private findOrCreateTeam(name: string): Team {
		const normalized = normalizeTeamName(name);
		const existing = this.teams.find((team) => normalizeTeamName(team.name) === normalized);
		if (existing) return existing;

		const team: Team = {
			id: id('team'),
			name: name.trim(),
			code: teamCode(name),
			createdAt: new Date().toISOString()
		};
		this.teams = [...this.teams, team];
		return team;
	}

	private hasEmail(email: string): boolean {
		return this.registrants.some((registrant) => registrant.email === normalizeEmail(email));
	}

	registerIndividual(input: IndividualRegistrationInput): RegistrationResult {
		this.syncFromStorage();
		const gateError = this.registrationGateError();
		if (gateError) return gateError;

		const errors: Record<string, string> = {};
		if (!input.name.trim()) errors.name = 'Enter your name.';
		if (!isValidEmail(input.email)) errors.email = 'Enter a valid email address.';
		if (input.entryType === 'individual-team' && !input.teamName?.trim()) {
			errors.teamName = 'Enter the team name shared by your teammates.';
		}
		if (isValidEmail(input.email) && this.hasEmail(input.email)) {
			errors.email = 'This email is already registered for this event.';
		}

		if (Object.keys(errors).length) return { ok: false, errors };

		const team =
			input.entryType === 'individual-team' && input.teamName
				? this.findOrCreateTeam(input.teamName)
				: null;

		this.registrants = [
			...this.registrants,
			{
				id: id('reg'),
				name: input.name.trim(),
				email: normalizeEmail(input.email),
				entryType: input.entryType,
				teamId: team?.id ?? null,
				source: 'individual',
				registeredAt: new Date().toISOString()
			}
		];
		this.persist();
		return { ok: true, teamId: team?.id };
	}

	registerWholeTeam(input: WholeTeamRegistrationInput): RegistrationResult {
		this.syncFromStorage();
		const gateError = this.registrationGateError();
		if (gateError) return gateError;

		const errors: Record<string, string> = {};
		if (!input.teamName.trim()) errors.teamName = 'Enter a team name.';
		if (!this.teamNameAvailable(input.teamName)) {
			errors.teamName = 'That team name is already registered. Ask the organiser to add you.';
		}

		const members = [input.captain, ...input.members];
		if (!input.captain.name.trim()) errors['captain.name'] = 'Enter the captain’s name.';
		if (!isValidEmail(input.captain.email))
			errors['captain.email'] = 'Enter a valid email address.';

		const seen: string[] = [];
		members.forEach((member, index) => {
			const key = index === 0 ? 'captain' : `member-${index - 1}`;
			if (index > 0 && !member.name.trim()) errors[`${key}.name`] = 'Enter this person’s name.';
			if (!isValidEmail(member.email)) {
				errors[`${key}.email`] = 'Enter a valid email address.';
			}
			const email = normalizeEmail(member.email);
			if (seen.includes(email)) errors[`${key}.email`] = 'Each teammate needs a unique email.';
			if (this.hasEmail(member.email)) errors[`${key}.email`] = 'This email is already registered.';
			seen.push(email);
		});

		if (Object.keys(errors).length) return { ok: false, errors };

		const team = this.findOrCreateTeam(input.teamName);
		const registeredAt = new Date().toISOString();
		this.registrants = [
			...this.registrants,
			...members.map((member, index) => ({
				id: id('reg'),
				name: member.name.trim(),
				email: normalizeEmail(member.email),
				entryType: 'team-member' as const,
				teamId: team.id,
				source: 'team-captain' as const,
				registeredAt: new Date(new Date(registeredAt).getTime() + index).toISOString()
			}))
		];
		this.persist();
		return { ok: true, teamId: team.id };
	}

	requestDemoAccess(email: string): DemoAccess {
		this.syncFromStorage();
		const normalizedEmail = normalizeEmail(email);
		const registrant = this.registrants.find((entry) => entry.email === normalizedEmail);

		const access: DemoAccess = registrant
			? {
					registrantId: registrant.id,
					name: registrant.name,
					email: registrant.email,
					teamId: registrant.teamId
				}
			: {
					registrantId: null,
					name: DEMO_TEAM_MEMBER,
					email: normalizedEmail,
					teamId: DEMO_TEAM_ID
				};

		this.demoAccess = access;
		this.persist();
		return access;
	}

	createTeam(name: string): ActionResult {
		this.syncFromStorage();
		if (!name.trim()) return { ok: false, errors: { name: 'Enter a team name.' } };
		if (!this.teamNameAvailable(name)) {
			return { ok: false, errors: { name: 'A team with that name already exists.' } };
		}
		this.findOrCreateTeam(name);
		this.persist();
		return { ok: true };
	}

	assignRegistrant(registrantId: string, teamId: string): ActionResult {
		this.syncFromStorage();
		const registrant = this.registrants.find((entry) => entry.id === registrantId);
		const team = this.teams.find((entry) => entry.id === teamId);
		if (!registrant || !team) return { ok: false, message: 'Registrant or team not found.' };

		this.registrants = this.registrants.map((entry) =>
			entry.id === registrantId
				? { ...entry, teamId, entryType: 'team-member', source: 'team-captain' }
				: entry
		);
		this.persist();
		return { ok: true, message: `${registrant.name} assigned to ${team.name}.` };
	}

	removeRegistrant(registrantId: string): ActionResult {
		this.syncFromStorage();
		const registrant = this.registrants.find((entry) => entry.id === registrantId);
		if (!registrant) return { ok: false, message: 'Registrant not found.' };
		this.registrants = this.registrants.filter((entry) => entry.id !== registrantId);
		if (this.demoAccess?.registrantId === registrantId) this.demoAccess = null;
		this.persist();
		return { ok: true, message: `${registrant.name} removed from the prototype list.` };
	}

	saveDraft(draft: Omit<SubmissionDraft, 'updatedAt'>): ActionResult {
		this.syncFromStorage();
		const nextDraft: SubmissionDraft = { ...draft, updatedAt: new Date().toISOString() };
		this.drafts = [...this.drafts.filter((entry) => entry.teamId !== draft.teamId), nextDraft];
		this.persist();
		return { ok: true, message: 'Draft saved in this browser.' };
	}

	submitProject(teamId: string, submittedBy: string): ActionResult {
		this.syncFromStorage();
		if (!this.event.submissionsOpen) {
			return { ok: false, message: 'Project submissions are closed.' };
		}
		if (this.submissions.some((submission) => submission.teamId === teamId)) {
			return { ok: false, message: 'This team has already submitted a project.' };
		}

		const draft = this.drafts.find((entry) => entry.teamId === teamId);
		if (!draft) return { ok: false, message: 'No complete draft was found.' };

		this.submissions = [
			...this.submissions,
			{
				id: id('submission'),
				teamId,
				submittedBy,
				appUrl: draft.appUrl,
				repositories: draft.repositories,
				about: draft.about,
				challenge: draft.challenge,
				videoUrl: draft.videoUrl,
				submittedAt: new Date().toISOString(),
				commitCapture: 'demo'
			}
		];
		this.persist();
		return { ok: true };
	}

	sendMessage(message: Omit<Message, 'id' | 'sentAt'>): ActionResult {
		this.syncFromStorage();
		if (!message.target.trim()) return { ok: false, errors: { target: 'Choose a recipient.' } };
		if (!message.body.trim()) return { ok: false, errors: { body: 'Write a message first.' } };

		this.messages = [
			{
				...message,
				id: id('message'),
				sentAt: new Date().toISOString()
			},
			...this.messages
		];
		this.persist();
		return { ok: true, message: 'Message recorded in the prototype outbox.' };
	}

	signInAdmin(email: string): ActionResult {
		if (!isValidEmail(email))
			return { ok: false, errors: { email: 'Enter a valid email address.' } };
		this.syncFromStorage();
		this.adminSession = { email: normalizeEmail(email), signedInAt: new Date().toISOString() };
		this.persist();
		return { ok: true };
	}

	signOutAdmin(): void {
		this.adminSession = null;
		this.demoAccess = null;
		this.persist();
	}
}

export const buildWeek = new MockBuildWeekService();
