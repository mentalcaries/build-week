import { browser } from '$app/env';
import { SvelteDate, SvelteMap, SvelteSet } from 'svelte/reactivity';
import { seedData, seedHistoryWorkspace } from '#lib/mock/data.js';
import type {
	AccessLinkResult,
	ActionResult,
	AdminSession,
	BuildWeekData,
	Certificate,
	CertificateAwardKind,
	CriteriaScores,
	DemoAccess,
	EmailAudience,
	EmailTemplate,
	EventConfig,
	EventWorkspace,
	IndividualRegistrationInput,
	Judge,
	JudgeReview,
	JudgeSession,
	ParticipantAccessLink,
	ParticipantProfile,
	ProjectType,
	PrototypeStore,
	PublicEventState,
	PublicWinnerEvent,
	RecordEmailInput,
	RegistrationResult,
	ResultAccessLink,
	ResultAward,
	ResultEntry,
	ResultParticipant,
	ResultRelease,
	ReviewInput,
	SaveEmailInput,
	SubmissionDraft,
	Team,
	TeamOrigin,
	TeamResultView,
	WholeTeamRegistrationInput
} from '#lib/types.js';
import { findUnknownVariables, renderTemplate } from '#lib/email/template.js';
import {
	combineFeedback,
	certificateAwardLabel,
	createCertificateReference,
	excerpt,
	normalizedScore,
	participantAward,
	rankEntries,
	resultLinkState
} from '#lib/results/results.js';
import {
	CRITERIA_MAX,
	PROJECT_CAPS,
	RUBRIC,
	SLOP_MAX,
	emptyScores,
	scoreBreakdown,
	validateScores
} from '#lib/judging/rubric.js';
import { formatEventDate, zonedDateTimeToDate } from '#lib/utils/format.js';
import type { BuildWeekService } from './contracts';

export const PROTOTYPE_STORAGE_KEY = 'build-week-prototype-v2';

function cloneSeed(): BuildWeekData {
	return structuredClone(seedData);
}

export const DEFAULT_EVENT_ID = 'event-build-week';

function seedWorkspace(): EventWorkspace {
	const seed = cloneSeed();
	return {
		id: DEFAULT_EVENT_ID,
		completedAt: null,
		event: seed.event,
		teams: seed.teams,
		registrants: seed.registrants,
		submissions: seed.submissions,
		drafts: seed.drafts,
		participantAccessLinks: seed.participantAccessLinks,
		judges: seed.judges,
		reviews: seed.reviews,
		emailSends: seed.emailSends,
		resultRelease: seed.resultRelease,
		resultAccessLinks: seed.resultAccessLinks,
		certificates: seed.certificates,
		auditEvents: seed.auditEvents
	};
}

function initialWorkspaces(): EventWorkspace[] {
	return [seedWorkspace(), structuredClone(seedHistoryWorkspace)];
}

function emptyWorkspace(id: string, event: EventConfig): EventWorkspace {
	return {
		id,
		completedAt: null,
		event,
		teams: [],
		registrants: [],
		submissions: [],
		drafts: [],
		participantAccessLinks: [],
		judges: [],
		reviews: [],
		emailSends: [],
		resultRelease: null,
		resultAccessLinks: [],
		certificates: [],
		auditEvents: []
	};
}

function eventDateRange(event: EventConfig): string {
	const start = formatEventDate(event.buildStart, event.timezone);
	const end = formatEventDate(event.buildEnd, event.timezone);
	if (!start && !end) return 'Dates to be announced';
	if (!end || start === end) return start;
	return `${start} – ${end}`;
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

export function teamChangesLockAt(event: EventConfig): Date | null {
	const start = zonedDateTimeToDate(event.buildStart, event.timezone);
	if (!start) return null;
	return new SvelteDate(start.getTime() - 24 * 60 * 60 * 1000);
}

export function isTeamChangesLocked(event: EventConfig, at = Date.now()): boolean {
	if (event.lifecycle === 'progress') return true;
	const lockAt = teamChangesLockAt(event);
	return Boolean(lockAt && at >= lockAt.getTime());
}

function id(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function resultToken(): string {
	if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
		return `res_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
	}
	return `res_${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

function countTeamMembers(registrants: BuildWeekData['registrants'], teamId: string): number {
	return registrants.filter((registrant) => registrant.teamId === teamId).length;
}

function activeJudges(judges: Judge[]): Judge[] {
	return judges.filter((judge) => judge.status === 'active');
}

class MockBuildWeekService implements BuildWeekService {
	events = $state<EventWorkspace[]>(initialWorkspaces());
	activeEventId = $state(DEFAULT_EVENT_ID);
	adminSession = $state<AdminSession | null>(null);
	demoAccess = $state<DemoAccess | null>(null);
	judgeSession = $state<JudgeSession | null>(null);
	emailTemplates = $state(cloneSeed().emailTemplates);
	initialized = $state(false);

	get workspace(): EventWorkspace {
		return this.events.find((workspace) => workspace.id === this.activeEventId) ?? this.events[0];
	}

	get event(): EventConfig {
		return this.workspace.event;
	}
	set event(value: EventConfig) {
		this.workspace.event = value;
	}

	get teams(): Team[] {
		return this.workspace.teams;
	}
	set teams(value: Team[]) {
		this.workspace.teams = value;
	}

	get registrants(): BuildWeekData['registrants'] {
		return this.workspace.registrants;
	}
	set registrants(value: BuildWeekData['registrants']) {
		this.workspace.registrants = value;
	}

	get submissions(): BuildWeekData['submissions'] {
		return this.workspace.submissions;
	}
	set submissions(value: BuildWeekData['submissions']) {
		this.workspace.submissions = value;
	}

	get drafts(): BuildWeekData['drafts'] {
		return this.workspace.drafts;
	}
	set drafts(value: BuildWeekData['drafts']) {
		this.workspace.drafts = value;
	}

	get participantAccessLinks(): ParticipantAccessLink[] {
		return this.workspace.participantAccessLinks;
	}
	set participantAccessLinks(value: ParticipantAccessLink[]) {
		this.workspace.participantAccessLinks = value;
	}

	get judges(): Judge[] {
		return this.workspace.judges;
	}
	set judges(value: Judge[]) {
		this.workspace.judges = value;
	}

	get reviews(): JudgeReview[] {
		return this.workspace.reviews;
	}
	set reviews(value: JudgeReview[]) {
		this.workspace.reviews = value;
	}

	get emailSends(): BuildWeekData['emailSends'] {
		return this.workspace.emailSends;
	}
	set emailSends(value: BuildWeekData['emailSends']) {
		this.workspace.emailSends = value;
	}

	get resultRelease(): ResultRelease | null {
		return this.workspace.resultRelease;
	}
	set resultRelease(value: ResultRelease | null) {
		this.workspace.resultRelease = value;
	}

	get resultAccessLinks(): ResultAccessLink[] {
		return this.workspace.resultAccessLinks;
	}
	set resultAccessLinks(value: ResultAccessLink[]) {
		this.workspace.resultAccessLinks = value;
	}

	get certificates(): Certificate[] {
		return this.workspace.certificates;
	}
	set certificates(value: Certificate[]) {
		this.workspace.certificates = value;
	}

	get auditEvents(): BuildWeekData['auditEvents'] {
		return this.workspace.auditEvents;
	}
	set auditEvents(value: BuildWeekData['auditEvents']) {
		this.workspace.auditEvents = value;
	}

	private normalizeWorkspace(input: Partial<EventWorkspace>): {
		workspace: EventWorkspace;
		migrated: boolean;
	} {
		let migrated = false;
		const legacy = (input.event ?? seedData.event) as Partial<EventConfig> & {
			publicState?: string;
		};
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
		const event: EventConfig = {
			...seedData.event,
			...legacy,
			lifecycle,
			registrationState,
			rulesVersion: legacy.rulesVersion ?? seedData.event.rulesVersion,
			completedAt: legacy.completedAt ?? input.completedAt ?? null
		};

		const teams = (input.teams ?? []).map((team) => ({ ...team, maxMembers: 4 }));
		const registrants = input.registrants ?? [];
		const submissions = (input.submissions ?? []).map((submission) => ({
			...submission,
			projectName:
				submission.projectName?.trim() ||
				teams.find((team) => team.id === submission.teamId)?.name ||
				'Untitled project'
		}));
		const drafts = (input.drafts ?? []).map((draft) => ({
			...draft,
			projectName: draft.projectName ?? ''
		}));
		const judges = input.judges ?? [];
		const reviews = input.reviews ?? [];
		const emailSends = (input.emailSends ?? []).map((send) => ({
			...send,
			teamId: send.teamId ?? null,
			deliveries: send.deliveries ?? []
		}));

		let release = input.resultRelease ?? null;
		if (release) {
			const entries: ResultEntry[] = (release.entries ?? []).map((entry) => {
				const projectType =
					entry.projectType ??
					submissions.find((submission) => submission.id === entry.submissionId)?.projectType ??
					'full-stack';
				const feedback = entry.feedback ?? [];
				return {
					...entry,
					projectType,
					projectName:
						entry.projectName ??
						submissions.find((submission) => submission.id === entry.submissionId)?.projectName ??
						'Untitled project',
					normalizedScore:
						entry.normalizedScore ?? normalizedScore(entry.averageScore, projectType),
					feedback,
					awards: Array.isArray(entry.awards) ? entry.awards : [],
					summary: entry.summary ?? combineFeedback(feedback)
				};
			});
			const hadAwards = Array.isArray(release.awards) && release.awards.length > 0;
			const winners = entries.filter((entry) => entry.rank === 1);
			const awards: ResultAward[] = hadAwards
				? release.awards
				: winners.map((entry) => ({
						kind: 'first-place',
						label: winners.length > 1 ? 'Joint first place' : 'First place',
						source: 'ranking',
						teamId: entry.teamId,
						teamName: entry.teamName,
						submissionId: entry.submissionId,
						joint: winners.length > 1,
						publicConsent: false
					}));
			if (!hadAwards) migrated = true;

			let participants = Array.isArray(release.participants) ? release.participants : [];
			if (!participants.length) {
				const releasedTeamIds = new Set(entries.map((entry) => entry.teamId));
				participants = registrants
					.filter(
						(registrant) => registrant.teamId !== null && releasedTeamIds.has(registrant.teamId)
					)
					.map((registrant) => {
						const teamId = registrant.teamId as string;
						const teamAwards = awards.filter((award) => award.teamId === teamId);
						return {
							registrantId: registrant.id,
							name: registrant.name,
							teamId,
							teamName: teams.find((team) => team.id === teamId)?.name ?? 'Unknown team',
							award: teamAwards.length ? participantAward(teamAwards) : ('participation' as const)
						};
					});
				migrated = true;
			}

			release = {
				...release,
				entries,
				awards,
				participants,
				publicWinners: release.publicWinners ?? awards.some((award) => award.publicConsent)
			};
		}

		let resultAccessLinks = input.resultAccessLinks ?? [];
		if (release && !resultAccessLinks.some((link) => link.releaseId === release.id)) {
			const createdAt = release.releasedAt;
			const expiresAt = new Date(
				new Date(createdAt).getTime() + 90 * 24 * 60 * 60 * 1000
			).toISOString();
			resultAccessLinks = this.resultLinksForEntries(
				release.id,
				release.entries,
				createdAt,
				expiresAt
			);
			migrated = true;
		}

		const certificates = (input.certificates ?? [])
			.filter(
				(certificate) =>
					certificate.teamId &&
					certificate.teamName &&
					Array.isArray(certificate.members) &&
					certificate.members.length > 0
			)
			.map((certificate) => ({
				...certificate,
				projectName: certificate.projectName ?? 'Untitled project',
				joint: certificate.joint ?? false
			}));

		return {
			workspace: {
				id: input.id ?? DEFAULT_EVENT_ID,
				completedAt: input.completedAt ?? event.completedAt ?? null,
				event,
				teams,
				registrants,
				submissions,
				drafts,
				participantAccessLinks: (input.participantAccessLinks ?? []).filter(
					(entry) => entry.token !== 'demo-link'
				),
				judges,
				reviews,
				emailSends,
				resultRelease: release,
				resultAccessLinks,
				certificates,
				auditEvents: input.auditEvents ?? []
			},
			migrated
		};
	}

	private applyStored(parsed: Partial<PrototypeStore> & Partial<BuildWeekData>): void {
		let migrated = false;
		let candidates: Partial<EventWorkspace>[];

		if (Array.isArray(parsed.events) && parsed.events.length) {
			candidates = parsed.events;
		} else if (parsed.event || parsed.teams || parsed.registrants) {
			candidates = [
				{
					id: DEFAULT_EVENT_ID,
					event: parsed.event,
					teams: parsed.teams,
					registrants: parsed.registrants,
					submissions: parsed.submissions,
					drafts: parsed.drafts,
					participantAccessLinks: parsed.participantAccessLinks,
					judges: parsed.judges,
					reviews: parsed.reviews,
					emailSends: parsed.emailSends,
					resultRelease: parsed.resultRelease,
					resultAccessLinks: parsed.resultAccessLinks,
					certificates: parsed.certificates,
					auditEvents: parsed.auditEvents
				}
			];
			migrated = true;
		} else {
			return;
		}

		const normalized = candidates.map((candidate) => this.normalizeWorkspace(candidate));
		if (normalized.some((entry) => entry.migrated)) migrated = true;
		const events = normalized.map((entry) => entry.workspace);

		if (!Array.isArray(parsed.events)) {
			const history = this.normalizeWorkspace(structuredClone(seedHistoryWorkspace)).workspace;
			if (!events.some((workspace) => workspace.id === history.id)) {
				events.push(history);
			}
		}

		if (parsed.adminSession !== undefined) this.adminSession = parsed.adminSession;
		if (parsed.demoAccess !== undefined) this.demoAccess = parsed.demoAccess;
		if (parsed.judgeSession !== undefined) this.judgeSession = parsed.judgeSession;
		if (Array.isArray(parsed.emailTemplates)) this.emailTemplates = parsed.emailTemplates;

		const activeEventId = events.some((workspace) => workspace.id === parsed.activeEventId)
			? (parsed.activeEventId as string)
			: events[0].id;
		if (activeEventId !== parsed.activeEventId) migrated = true;

		this.events = events;
		this.activeEventId = activeEventId;

		if (
			this.demoAccess &&
			!this.workspace.registrants.some((entry) => entry.id === this.demoAccess?.registrantId)
		) {
			this.demoAccess = null;
			migrated = true;
		}

		if (migrated) this.persist();
	}

	initialize(): void {
		if (!browser || this.initialized) return;
		this.syncFromStorage();
		this.initialized = true;
	}

	syncFromStorage(): void {
		if (!browser) return;

		try {
			const stored = localStorage.getItem(PROTOTYPE_STORAGE_KEY);
			if (!stored) return;
			this.applyStored(JSON.parse(stored) as Partial<PrototypeStore> & Partial<BuildWeekData>);
		} catch {
			// Corrupt prototype state should not take down the UI.
		}
	}

	private assertMutable(): ActionResult | null {
		if (this.event.completedAt) {
			return {
				ok: false,
				message: 'This event is complete and read-only. Results links can still be resent.'
			};
		}
		return null;
	}

	private addAuditTo(
		workspace: EventWorkspace,
		action: string,
		summary: string,
		teamId: string | null = null
	): void {
		workspace.auditEvents = [
			{
				id: id('audit'),
				eventId: workspace.id,
				actor:
					this.adminSession?.email ??
					this.demoAccess?.name ??
					this.judges.find((judge) => judge.id === this.judgeSession?.judgeId)?.name ??
					'system',
				action,
				summary,
				teamId,
				createdAt: new Date().toISOString()
			},
			...workspace.auditEvents
		];
	}

	private persist(): void {
		if (!browser) return;

		const data: PrototypeStore = {
			version: 3,
			events: this.events,
			activeEventId: this.activeEventId,
			adminSession: this.adminSession,
			demoAccess: this.demoAccess,
			judgeSession: this.judgeSession,
			emailTemplates: this.emailTemplates
		};
		localStorage.setItem(PROTOTYPE_STORAGE_KEY, JSON.stringify(data));
	}

	private addAudit(action: string, summary: string, teamId: string | null = null): void {
		this.addAuditTo(this.workspace, action, summary, teamId);
	}

	reset(): void {
		const fresh = initialWorkspaces();
		this.events = fresh;
		this.activeEventId = fresh[0].id;
		this.adminSession = null;
		this.demoAccess = null;
		this.judgeSession = null;
		this.emailTemplates = cloneSeed().emailTemplates;
		this.persist();
	}

	switchEvent(eventId: string): ActionResult {
		this.syncFromStorage();
		const target = this.events.find((workspace) => workspace.id === eventId);
		if (!target) return { ok: false, message: 'Event not found.' };
		if (target.completedAt) {
			return {
				ok: false,
				message: 'Completed events are read-only. Open the event archive to review it.'
			};
		}
		if (target.id === this.activeEventId) return { ok: true, message: 'Event already selected.' };
		this.activeEventId = target.id;
		this.demoAccess = null;
		this.judgeSession = null;
		this.persist();
		return { ok: true, message: `Switched to ${target.event.name}.` };
	}

	markEventComplete(): ActionResult {
		this.syncFromStorage();
		if (this.event.completedAt) {
			return { ok: false, message: 'This event is already complete.' };
		}
		if (!this.resultRelease) {
			return { ok: false, message: 'Approve the event results before marking it complete.' };
		}
		const completedAt = new Date().toISOString();
		const workspace = this.workspace;
		workspace.completedAt = completedAt;
		workspace.event = {
			...workspace.event,
			completedAt,
			registrationState: 'closed',
			submissionsOpen: false
		};
		this.addAuditTo(workspace, 'event.completed', `${workspace.event.name} marked complete.`);
		const next = this.events.find((entry) => entry.id !== workspace.id && !entry.completedAt);
		if (next) this.activeEventId = next.id;
		this.persist();
		return {
			ok: true,
			message: `${workspace.event.name} is complete. Its archive is read-only.`
		};
	}

	createEvent(input: {
		name: string;
		buildStart: string;
		buildEnd: string;
		timezone: string;
	}): ActionResult & { eventId?: string } {
		this.syncFromStorage();
		if (!input.name.trim()) return { ok: false, errors: { name: 'Enter an event name.' } };
		if (
			this.events.some(
				(workspace) => normalizeTeamName(workspace.event.name) === normalizeTeamName(input.name)
			)
		) {
			return { ok: false, errors: { name: 'An event with that name already exists.' } };
		}
		const start = zonedDateTimeToDate(input.buildStart, input.timezone);
		const end = zonedDateTimeToDate(input.buildEnd, input.timezone);
		if (!start) {
			return { ok: false, errors: { buildStart: 'Enter a valid build start.' } };
		}
		if (!end) {
			return { ok: false, errors: { buildEnd: 'Enter a valid build end.' } };
		}
		if (start >= end) {
			return { ok: false, errors: { buildEnd: 'Build end must be after the build start.' } };
		}
		const eventId = id('event');
		const event: EventConfig = {
			...cloneSeed().event,
			name: input.name.trim(),
			lifecycle: 'upcoming',
			registrationState: 'not_open',
			buildStart: input.buildStart,
			buildEnd: input.buildEnd,
			timezone: input.timezone,
			submissionsOpen: false
		};
		const workspace = emptyWorkspace(eventId, event);
		this.events = [...this.events, workspace];
		this.activeEventId = eventId;
		this.demoAccess = null;
		this.judgeSession = null;
		this.persist();
		return { ok: true, message: `${event.name} created.`, eventId };
	}

	historicalParticipants(): ParticipantProfile[] {
		const profiles = new SvelteMap<string, ParticipantProfile>();

		for (const workspace of this.events) {
			const release = workspace.resultRelease;
			for (const registrant of workspace.registrants) {
				const email = normalizeEmail(registrant.email);
				if (!email) continue;
				const profile = profiles.get(email) ?? { name: registrant.name, email, events: [] };
				if (profile.events.some((entry) => entry.eventId === workspace.id)) continue;

				const submission = workspace.submissions.find((item) => item.teamId === registrant.teamId);
				const entry = release?.entries.find((item) => item.teamId === registrant.teamId);
				const team = workspace.teams.find((item) => item.id === registrant.teamId);
				const awards =
					release?.awards
						.filter((award) => award.teamId === registrant.teamId)
						.map((award) => award.label) ?? [];

				profile.events.push({
					eventId: workspace.id,
					eventName: workspace.event.name,
					eventStart: workspace.event.buildStart,
					eventDates: eventDateRange(workspace.event),
					teamId: registrant.teamId,
					teamName: team?.name ?? entry?.teamName ?? null,
					projectName: submission?.projectName ?? entry?.projectName ?? null,
					status: submission ? 'submitted' : registrant.teamId ? 'teamed' : 'registered',
					awards
				});
				profiles.set(email, profile);
			}
		}

		return [...profiles.values()]
			.map((profile) => ({
				...profile,
				events: profile.events.sort((a, b) => b.eventStart.localeCompare(a.eventStart))
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	publicWinnerEvents(): PublicWinnerEvent[] {
		return this.events
			.flatMap((workspace) => {
				const release = workspace.resultRelease;
				if (!release) return [];
				const groups = new SvelteMap<string, PublicWinnerEvent['winners'][number]>();
				for (const award of release.awards) {
					if (award.kind !== 'first-place' && award.kind !== 'audience-choice') continue;
					if (!award.publicConsent) continue;
					const entry = release.entries.find((item) => item.teamId === award.teamId);
					if (!entry) continue;
					const submission = workspace.submissions.find((item) => item.id === entry.submissionId);
					const existing = groups.get(award.teamId);
					if (existing) {
						if (!existing.labels.includes(award.label)) existing.labels.push(award.label);
						continue;
					}
					groups.set(award.teamId, {
						teamId: award.teamId,
						teamName: award.teamName,
						projectName: submission?.projectName ?? entry.projectName ?? 'Untitled project',
						labels: [award.label],
						summary: excerpt(submission?.about ?? ''),
						appUrl: submission?.appUrl ?? '',
						repositories: submission?.repositories ?? []
					});
				}
				if (!groups.size) return [];
				return [
					{
						eventId: workspace.id,
						eventName: workspace.event.name,
						eventDates: eventDateRange(workspace.event),
						releasedAt: release.releasedAt,
						winners: [...groups.values()]
					}
				];
			})
			.sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
	}

	setPublicPreview(state: PublicEventState): void {
		this.syncFromStorage();
		if (this.event.completedAt) return;
		const presets: Record<
			PublicEventState,
			Pick<EventConfig, 'lifecycle' | 'registrationState'>
		> = {
			open: { lifecycle: 'upcoming', registrationState: 'open' },
			upcoming: { lifecycle: 'upcoming', registrationState: 'not_open' },
			progress: { lifecycle: 'progress', registrationState: 'closed' },
			tba: { lifecycle: 'tba', registrationState: 'not_open' },
			complete: { lifecycle: 'upcoming', registrationState: 'closed' }
		};
		this.event = { ...this.event, ...presets[state] };
		this.persist();
	}

	updateEvent(values: Pick<EventConfig, 'name' | 'buildStart' | 'buildEnd' | 'timezone'>): void {
		this.syncFromStorage();
		if (this.event.completedAt) return;
		this.event = { ...this.event, ...values };
		this.persist();
	}

	setRegistrationOpen(open: boolean): void {
		this.syncFromStorage();
		if (this.event.completedAt) return;
		this.event = { ...this.event, registrationState: open ? 'open' : 'closed' };
		this.persist();
	}

	setSubmissionsOpen(open: boolean): void {
		this.syncFromStorage();
		if (this.event.completedAt) return;
		this.event = { ...this.event, submissionsOpen: open };
		this.persist();
	}

	private registrationGateError(): RegistrationResult | null {
		if (this.event.completedAt) {
			return {
				ok: false,
				errors: { general: 'This event is complete and no longer accepting registrations.' }
			};
		}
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

	private uniqueTeamCode(name: string): string {
		const base = teamCode(name) || 'HS-TEAM';
		let code = base;
		let suffix = 2;
		while (this.teams.some((team) => team.code === code)) {
			code = `${base}-${suffix++}`;
		}
		return code;
	}

	private findOrCreateTeam(name: string, origin: TeamOrigin = 'self-organised'): Team {
		const normalized = normalizeTeamName(name);
		const existing = this.teams.find((team) => normalizeTeamName(team.name) === normalized);
		if (existing) return existing;

		const team: Team = {
			id: id('team'),
			name: name.trim(),
			code: this.uniqueTeamCode(name),
			origin,
			captainId: null,
			maxMembers: 4,
			consentStatus: origin === 'organiser' ? 'not_required' : 'pending',
			createdAt: new Date().toISOString()
		};
		this.teams = [...this.teams, team];
		this.addAudit(
			'team.created',
			`${team.name} created as a ${origin === 'organiser' ? 'organiser' : 'self-organised'} team.`,
			team.id
		);
		return team;
	}

	private hasEmail(email: string): boolean {
		return this.registrants.some((registrant) => registrant.email === normalizeEmail(email));
	}

	private invalidateParticipantLinks(registrantId: string): void {
		const now = new Date().toISOString();
		this.participantAccessLinks = this.participantAccessLinks.map((entry) =>
			entry.registrantId === registrantId && !entry.usedAt ? { ...entry, usedAt: now } : entry
		);
	}

	registerIndividual(input: IndividualRegistrationInput): RegistrationResult {
		this.syncFromStorage();
		const gateError = this.registrationGateError();
		if (gateError) return gateError;
		if (input.entryType === 'individual-team' && isTeamChangesLocked(this.event)) {
			return {
				ok: false,
				errors: {
					general:
						'Registration is closed for team changes while rosters are finalised before kickoff.'
				}
			};
		}

		const errors: Record<string, string> = {};
		if (!input.name.trim()) errors.name = 'Enter your name.';
		if (!isValidEmail(input.email)) errors.email = 'Enter a valid email address.';
		if (input.entryType === 'individual-team' && !input.teamName?.trim()) {
			errors.teamName = 'Enter the team name shared by your teammates.';
		}
		if (isValidEmail(input.email) && this.hasEmail(input.email)) {
			errors.email = 'This email is already registered for this event.';
		}

		if (input.entryType === 'individual-team' && input.teamName) {
			const existingTeam = this.teams.find(
				(team) => normalizeTeamName(team.name) === normalizeTeamName(input.teamName ?? '')
			);
			if (
				existingTeam &&
				countTeamMembers(this.registrants, existingTeam.id) >= existingTeam.maxMembers
			) {
				errors.teamName = `${existingTeam.name} is already at the ${existingTeam.maxMembers}-person limit.`;
			}
			if (
				existingTeam &&
				this.submissions.some((submission) => submission.teamId === existingTeam.id)
			) {
				errors.teamName = `${existingTeam.name} has already submitted a project and its roster is locked.`;
			}
		}

		if (Object.keys(errors).length) return { ok: false, errors };

		const team =
			input.entryType === 'individual-team' && input.teamName
				? this.findOrCreateTeam(input.teamName)
				: null;
		const registrantId = id('reg');

		this.registrants = [
			...this.registrants,
			{
				id: registrantId,
				name: input.name.trim(),
				email: normalizeEmail(input.email),
				entryType: input.entryType,
				teamId: team?.id ?? null,
				source: 'individual',
				registeredAt: new Date().toISOString()
			}
		];

		if (team) {
			this.teams = this.teams.map((entry) =>
				entry.id === team.id && !entry.captainId ? { ...entry, captainId: registrantId } : entry
			);
			this.addAudit('membership.joined', `${input.name.trim()} joined ${team.name}.`, team.id);
		}
		this.persist();
		return { ok: true, teamId: team?.id };
	}

	registerWholeTeam(input: WholeTeamRegistrationInput): RegistrationResult {
		this.syncFromStorage();
		const gateError = this.registrationGateError();
		if (gateError) return gateError;
		if (isTeamChangesLocked(this.event)) {
			return {
				ok: false,
				errors: {
					general: 'New team registration is closed while rosters are finalised before kickoff.'
				}
			};
		}

		const errors: Record<string, string> = {};
		if (!input.teamName.trim()) errors.teamName = 'Enter a team name.';
		if (!this.teamNameAvailable(input.teamName)) {
			errors.teamName = 'That team name is already registered. Ask the organiser to add you.';
		}

		const members = [input.captain, ...input.members];
		if (members.length > 4) {
			errors.general = 'Teams can have at most four members.';
		}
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
		const registrantIds = members.map((member, index) => {
			const registrantId = id('reg');
			this.registrants = [
				...this.registrants,
				{
					id: registrantId,
					name: member.name.trim(),
					email: normalizeEmail(member.email),
					entryType: 'team-member',
					teamId: team.id,
					source: 'team-captain',
					registeredAt: new Date(new Date(registeredAt).getTime() + index).toISOString()
				}
			];
			return registrantId;
		});

		this.teams = this.teams.map((entry) =>
			entry.id === team.id
				? {
						...entry,
						captainId: entry.captainId ?? registrantIds[0],
						consentStatus: entry.origin === 'organiser' ? 'not_required' : entry.consentStatus
					}
				: entry
		);
		this.addAudit(
			'team.registered',
			`${team.name} registered with ${members.length} ${members.length === 1 ? 'member' : 'members'}.`,
			team.id
		);
		this.persist();
		return { ok: true, teamId: team.id };
	}

	requestParticipantLink(email: string): AccessLinkResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const registrant = this.registrants.find((entry) => entry.email === normalizeEmail(email));
		if (!registrant) {
			return {
				ok: true,
				message: 'If this email belongs to a registered team, a submission link is on its way.'
			};
		}

		const now = new Date();
		const link: ParticipantAccessLink = {
			id: id('access'),
			token: id('token'),
			registrantId: registrant.id,
			name: registrant.name,
			email: registrant.email,
			teamId: registrant.teamId,
			usedAt: null,
			expiresAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
			createdAt: now.toISOString()
		};
		const nowIso = now.toISOString();
		this.participantAccessLinks = [
			...this.participantAccessLinks.map((entry) =>
				entry.registrantId === registrant.id && !entry.usedAt ? { ...entry, usedAt: nowIso } : entry
			),
			link
		];
		this.persist();
		return {
			ok: true,
			token: link.token,
			message: 'If this email belongs to a registered team, a submission link is on its way.'
		};
	}

	private findParticipantAccessLink(token: string): {
		link: ParticipantAccessLink;
		workspace: EventWorkspace;
	} | null {
		for (const workspace of this.events) {
			const link = workspace.participantAccessLinks.find((entry) => entry.token === token);
			if (link) return { link, workspace };
		}
		return null;
	}

	getParticipantAccessLink(token: string): ParticipantAccessLink | null {
		this.syncFromStorage();
		const found = this.findParticipantAccessLink(token);
		if (!found || found.link.usedAt || new Date(found.link.expiresAt).getTime() <= Date.now()) {
			return null;
		}
		return found.link;
	}

	redeemParticipantAccessLink(token: string): AccessLinkResult {
		this.syncFromStorage();
		const found = this.findParticipantAccessLink(token);
		if (!found || found.link.usedAt || new Date(found.link.expiresAt).getTime() <= Date.now()) {
			return {
				ok: false,
				message: 'This submission link is invalid, expired, or has already been used.'
			};
		}

		const { link, workspace } = found;
		const registrant = workspace.registrants.find((entry) => entry.id === link.registrantId);
		if (!registrant || registrant.teamId !== link.teamId) {
			workspace.participantAccessLinks = workspace.participantAccessLinks.map((entry) =>
				entry.id === link.id ? { ...entry, usedAt: new Date().toISOString() } : entry
			);
			this.persist();
			return {
				ok: false,
				message: 'Your team assignment changed. Request a new submission link.'
			};
		}

		this.activeEventId = workspace.id;
		this.demoAccess = {
			registrantId: registrant.id,
			name: registrant.name,
			email: registrant.email,
			teamId: registrant.teamId
		};
		workspace.participantAccessLinks = workspace.participantAccessLinks.map((entry) =>
			entry.id === link.id ? { ...entry, usedAt: new Date().toISOString() } : entry
		);
		this.persist();
		return { ok: true };
	}

	createTeam(name: string, origin: TeamOrigin = 'organiser'): RegistrationResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (!name.trim()) return { ok: false, errors: { name: 'Enter a team name.' } };
		if (!this.teamNameAvailable(name)) {
			return { ok: false, errors: { name: 'A team with that name already exists.' } };
		}
		if (isTeamChangesLocked(this.event)) {
			return {
				ok: false,
				errors: { name: 'Team changes are locked because the event starts within 24 hours.' }
			};
		}
		const team = this.findOrCreateTeam(name, origin);
		this.persist();
		return { ok: true, teamId: team.id };
	}

	assignRegistrant(registrantId: string, teamId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const registrant = this.registrants.find((entry) => entry.id === registrantId);
		const target = this.teams.find((entry) => entry.id === teamId);
		if (!registrant || !target) return { ok: false, message: 'Registrant or team not found.' };
		if (registrant.teamId === teamId) {
			return { ok: false, message: `${registrant.name} is already in ${target.name}.` };
		}
		if (isTeamChangesLocked(this.event)) {
			return {
				ok: false,
				message: 'Roster changes are locked because the event starts within 24 hours.'
			};
		}
		if (this.submissions.some((submission) => submission.teamId === teamId)) {
			return { ok: false, message: `${target.name} has already submitted a project.` };
		}
		if (
			registrant.teamId &&
			this.submissions.some((submission) => submission.teamId === registrant.teamId)
		) {
			return { ok: false, message: 'This member’s current team has already submitted a project.' };
		}
		if (countTeamMembers(this.registrants, teamId) >= target.maxMembers) {
			return {
				ok: false,
				message: `${target.name} is full (${target.maxMembers}/${target.maxMembers}).`
			};
		}

		const previousTeamId = registrant.teamId;
		this.registrants = this.registrants.map((entry) =>
			entry.id === registrantId ? { ...entry, teamId, entryType: 'team-member' } : entry
		);
		this.teams = this.teams.map((team) => {
			if (team.id === previousTeamId && team.captainId === registrantId) {
				const successor = this.registrants.find(
					(entry) => entry.teamId === previousTeamId && entry.id !== registrantId
				);
				return { ...team, captainId: successor?.id ?? null };
			}
			if (team.id === teamId && !team.captainId) {
				return { ...team, captainId: registrantId };
			}
			return team;
		});
		if (this.demoAccess?.registrantId === registrantId) {
			this.demoAccess = { ...this.demoAccess, teamId };
		}
		this.invalidateParticipantLinks(registrantId);
		this.addAudit(
			'membership.reassigned',
			`${registrant.name} moved ${previousTeamId ? 'between teams' : 'into'} ${target.name}.`,
			teamId
		);
		this.persist();
		return { ok: true, message: `${registrant.name} assigned to ${target.name}.` };
	}

	unassignRegistrant(registrantId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const registrant = this.registrants.find((entry) => entry.id === registrantId);
		if (!registrant) return { ok: false, message: 'Registrant not found.' };
		if (isTeamChangesLocked(this.event)) {
			return {
				ok: false,
				message: 'Roster changes are locked because the event starts within 24 hours.'
			};
		}
		if (
			registrant.teamId &&
			this.submissions.some((submission) => submission.teamId === registrant.teamId)
		) {
			return { ok: false, message: 'This team has already submitted a project.' };
		}

		const previousTeamId = registrant.teamId;
		const previousTeam = this.teams.find((team) => team.id === previousTeamId);
		this.registrants = this.registrants.map((entry) =>
			entry.id === registrantId ? { ...entry, teamId: null, entryType: 'solo' } : entry
		);
		if (previousTeam) {
			const successor = this.registrants.find(
				(entry) => entry.teamId === previousTeam.id && entry.id !== registrantId
			);
			this.teams = this.teams.map((team) =>
				team.id === previousTeam.id && team.captainId === registrantId
					? { ...team, captainId: successor?.id ?? null }
					: team
			);
		}
		if (this.demoAccess?.registrantId === registrantId) {
			this.demoAccess = { ...this.demoAccess, teamId: null };
		}
		this.invalidateParticipantLinks(registrantId);
		this.addAudit(
			'membership.removed',
			`${registrant.name} returned to the team-matching pool.`,
			previousTeamId
		);
		this.persist();
		return { ok: true, message: `${registrant.name} returned to the team-matching pool.` };
	}

	removeRegistrant(registrantId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const registrant = this.registrants.find((entry) => entry.id === registrantId);
		if (!registrant) return { ok: false, message: 'Registrant not found.' };
		if (isTeamChangesLocked(this.event)) {
			return { ok: false, message: 'Roster changes are locked before kickoff.' };
		}
		if (
			registrant.teamId &&
			this.submissions.some((submission) => submission.teamId === registrant.teamId)
		) {
			return { ok: false, message: 'This team has already submitted a project.' };
		}

		const previousTeamId = registrant.teamId;
		this.registrants = this.registrants.filter((entry) => entry.id !== registrantId);
		if (previousTeamId) {
			const successor = this.registrants.find((entry) => entry.teamId === previousTeamId);
			this.teams = this.teams.map((team) =>
				team.id === previousTeamId && team.captainId === registrantId
					? { ...team, captainId: successor?.id ?? null }
					: team
			);
		}
		if (this.demoAccess?.registrantId === registrantId) this.demoAccess = null;
		this.invalidateParticipantLinks(registrantId);
		this.addAudit(
			'registration.removed',
			`${registrant.name} removed from the event.`,
			previousTeamId
		);
		this.persist();
		return { ok: true, message: `${registrant.name} removed from the prototype list.` };
	}

	saveDraft(draft: Omit<SubmissionDraft, 'updatedAt'>): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const nextDraft: SubmissionDraft = { ...draft, updatedAt: new Date().toISOString() };
		this.drafts = [...this.drafts.filter((entry) => entry.teamId !== draft.teamId), nextDraft];
		this.persist();
		return { ok: true, message: 'Draft saved in this browser.' };
	}

	submitProject(
		teamId: string,
		submittedBy: string,
		submittedByRegistrantId: string
	): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (!this.event.submissionsOpen || this.resultRelease) {
			return { ok: false, message: 'Project submissions are closed.' };
		}
		if (this.submissions.some((submission) => submission.teamId === teamId)) {
			return { ok: false, message: 'This team has already submitted a project.' };
		}
		const team = this.teams.find((entry) => entry.id === teamId);
		const members = this.registrants.filter((registrant) => registrant.teamId === teamId);
		const submittingMember = members.find((entry) => entry.id === submittedByRegistrantId);
		if (!team) return { ok: false, message: 'Team not found.' };
		if (!submittingMember) {
			return {
				ok: false,
				message: 'Your team assignment changed. Request a new submission link.'
			};
		}
		if (members.length < 2) {
			return { ok: false, message: 'Teams need at least two members before submitting.' };
		}
		if (members.length > team.maxMembers) {
			return { ok: false, message: 'This team is over capacity and cannot submit.' };
		}

		const draft = this.drafts.find((entry) => entry.teamId === teamId);
		if (!draft) return { ok: false, message: 'No complete draft was found.' };
		if (!draft.projectName.trim()) {
			return { ok: false, message: 'Add a project or application name.' };
		}
		if (draft.projectName.trim().length > 80) {
			return { ok: false, message: 'Keep the project name under 80 characters.' };
		}
		const repositories = draft.repositories.map((repository) => repository.trim()).filter(Boolean);
		if (!repositories.length) {
			return { ok: false, message: 'Add at least one GitHub repository.' };
		}
		if (new Set(repositories).size !== repositories.length) {
			return { ok: false, message: 'Each GitHub repository may only be listed once.' };
		}

		this.submissions = [
			...this.submissions,
			{
				id: id('submission'),
				teamId,
				submittedBy,
				projectName: draft.projectName.trim(),
				projectType: draft.projectType,
				appUrl: draft.appUrl,
				backendUrl: draft.backendUrl || null,
				repositories,
				about: draft.about,
				challenge: draft.challenge,
				videoUrl: draft.videoUrl,
				submittedAt: new Date().toISOString(),
				commitCapture: 'demo',
				commitSnapshot: repositories.map((repository) => ({
					repositoryUrl: repository,
					defaultBranch: 'main',
					commitSha: 'pending-backend',
					committedAt: 'pending-backend'
				}))
			}
		];
		this.addAudit('submission.received', `${team.name} submitted a project.`, teamId);
		this.persist();
		return { ok: true, message: 'Project submitted.' };
	}

	saveEmailTemplate(input: SaveEmailInput): ActionResult {
		this.syncFromStorage();
		const errors: Record<string, string> = {};
		if (!input.name.trim()) errors.name = 'Enter a template name.';
		if (!input.subject.trim()) errors.subject = 'Enter a subject.';
		if (!input.body.trim()) errors.body = 'Write the email body.';
		const unknownVariables = findUnknownVariables(`${input.subject} ${input.body}`);
		if (unknownVariables.length) {
			errors.body = `Unknown merge variable${unknownVariables.length === 1 ? '' : 's'}: ${unknownVariables.join(', ')}.`;
		}
		if (Object.keys(errors).length) return { ok: false, errors };

		const template: EmailTemplate = {
			id: input.id ?? id('template'),
			name: input.name.trim(),
			category: input.category,
			subject: input.subject.trim(),
			body: input.body.trim(),
			updatedAt: new Date().toISOString()
		};
		this.emailTemplates = [
			...this.emailTemplates.filter((entry) => entry.id !== template.id),
			template
		];
		this.addAudit('email.template_saved', `Email template “${template.name}” saved.`);
		this.persist();
		return { ok: true, message: `${template.name} saved.` };
	}

	private emailRecipients(audience: EmailAudience): {
		registrants: BuildWeekData['registrants'];
		label: string;
	} {
		if (audience.kind === 'registrant') {
			const registrant = this.registrants.find((entry) => entry.id === audience.id);
			return {
				registrants: registrant ? [registrant] : [],
				label: registrant ? registrant.name : 'No recipient selected'
			};
		}
		if (audience.kind === 'team') {
			const team = this.teams.find((entry) => entry.id === audience.id);
			return {
				registrants: this.registrants.filter((entry) => entry.teamId === audience.id),
				label: team?.name ?? 'No team selected'
			};
		}
		return { registrants: this.registrants, label: 'All registered participants' };
	}

	private renderEmail(
		subject: string,
		body: string,
		registrant: BuildWeekData['registrants'][number],
		resultsUrl?: string,
		workspace: EventWorkspace = this.workspace
	): { subject: string; body: string } {
		const team = workspace.teams.find((entry) => entry.id === registrant.teamId);
		const submission = workspace.submissions.find((entry) => entry.teamId === registrant.teamId);
		const origin = browser ? window.location.origin : '';
		const values = {
			'participant.name': registrant.name,
			'participant.first_name': registrant.name.split(' ')[0],
			'team.name': team?.name ?? 'your team',
			'submission.project_name': submission?.projectName ?? 'your project',
			'event.name': workspace.event.name,
			'event.rules_url': `${origin}/rules/v/${workspace.event.rulesVersion}`,
			'submission.link': `${origin}/access`,
			'submission.url': `${origin}/submit`,
			'results.url': resultsUrl ?? `${origin}/results`
		};
		return {
			subject: renderTemplate(subject, values),
			body: renderTemplate(body, values)
		};
	}

	recordEmailSend(input: RecordEmailInput): ActionResult {
		this.syncFromStorage();
		const template = this.emailTemplates.find((entry) => entry.id === input.templateId);
		if (!template) return { ok: false, message: 'Select an email template.' };
		if (template.id === 'template-submission-access' && input.audience.kind !== 'registrant') {
			return {
				ok: false,
				message: 'Submission access emails can only be recorded for one participant.'
			};
		}
		if (input.trigger === 'kickoff' && this.emailSends.some((send) => send.trigger === 'kickoff')) {
			return { ok: false, message: 'The kickoff email has already been recorded.' };
		}
		const { registrants, label } = this.emailRecipients(input.audience);
		if (!registrants.length) {
			return { ok: false, message: 'The selected audience has no recipients.' };
		}
		const deliveries = registrants.map((recipient) => ({
			name: recipient.name,
			email: recipient.email,
			...this.renderEmail(template.subject, template.body, recipient)
		}));
		const rendered = deliveries[0];
		this.emailSends = [
			{
				id: id('email'),
				templateId: template.id,
				templateName: template.name,
				subject: rendered.subject,
				body: rendered.body,
				audienceLabel: label,
				recipients: registrants.map((entry) => entry.email),
				deliveries,
				status: 'recorded',
				trigger: input.trigger ?? 'manual',
				createdAt: new Date().toISOString()
			},
			...this.emailSends
		];
		this.addAudit('email.recorded', `“${template.name}” recorded for ${label}.`);
		this.persist();
		return { ok: true, message: `Email recorded for ${label}. No message was delivered.` };
	}

	requestJudgeAccess(email: string): Judge | null {
		this.syncFromStorage();
		return (
			this.judges.find(
				(judge) => judge.email === normalizeEmail(email) && judge.status !== 'revoked'
			) ?? null
		);
	}

	acceptJudgeInvite(token: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const judge = this.judges.find((entry) => entry.inviteToken === token);
		if (!judge) return { ok: false, message: 'This judge invitation is invalid or has expired.' };
		if (judge.status === 'revoked') {
			return { ok: false, message: 'This judge invitation is invalid or has expired.' };
		}
		this.judges = this.judges.map((entry) =>
			entry.id === judge.id
				? { ...entry, status: 'active', activatedAt: new Date().toISOString() }
				: entry
		);
		this.judgeSession = { judgeId: judge.id, signedInAt: new Date().toISOString() };
		this.addAudit('judge.signed_in', `${judge.name} accepted the judge invitation.`);
		this.persist();
		return { ok: true };
	}

	signOutJudge(): void {
		this.syncFromStorage();
		this.judgeSession = null;
		this.persist();
	}

	inviteJudge(name: string, email: string): RegistrationResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const errors: Record<string, string> = {};
		if (!name.trim()) errors.name = 'Enter the judge’s name.';
		if (!isValidEmail(email)) errors.email = 'Enter a valid email address.';
		const normalized = normalizeEmail(email);
		if (this.judges.some((judge) => judge.email === normalized)) {
			errors.email = 'This judge has already been invited.';
		}
		if (Object.keys(errors).length) return { ok: false, errors };

		const judge: Judge = {
			id: id('judge'),
			name: name.trim(),
			email: normalized,
			status: 'invited',
			inviteToken: id('judge-invite'),
			invitedAt: new Date().toISOString(),
			activatedAt: null
		};
		this.judges = [...this.judges, judge];
		this.addAudit('judge.invited', `${judge.name} invited as a judge.`);
		this.persist();
		return { ok: true, message: `${judge.name} invited.`, teamId: judge.id };
	}

	revokeJudge(judgeId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const judge = this.judges.find((entry) => entry.id === judgeId);
		if (!judge) return { ok: false, message: 'Judge not found.' };
		this.judges = this.judges.map((entry) =>
			entry.id === judgeId ? { ...entry, status: 'revoked' } : entry
		);
		if (this.judgeSession?.judgeId === judgeId) this.judgeSession = null;
		this.addAudit('judge.revoked', `${judge.name}’s judge access was revoked.`);
		this.persist();
		return { ok: true, message: `${judge.name} revoked.` };
	}

	saveReview(
		judgeId: string,
		submissionId: string,
		input: ReviewInput,
		submit: boolean
	): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const judge = this.judges.find((entry) => entry.id === judgeId);
		if (!judge || judge.status !== 'active') {
			return { ok: false, message: 'Your judge access is not active.' };
		}
		const submission = this.submissions.find((entry) => entry.id === submissionId);
		if (!submission) return { ok: false, message: 'Submission not found.' };
		const existing = this.reviews.find(
			(review) => review.judgeId === judgeId && review.submissionId === submissionId
		);
		if (existing?.status === 'submitted') {
			return { ok: false, message: 'This review has already been submitted.' };
		}
		const scores = { ...input.scores };
		if (submission.projectType === 'frontend-only') scores.backendDeployment = 0;
		const errors = validateScores(scores, input.slopPenalty, submission.projectType);
		if (!submit) {
			delete errors.creativity;
			delete errors.functionality;
			delete errors.engineering;
			delete errors.uiUx;
			delete errors.frontendDeployment;
			delete errors.backendDeployment;
			delete errors.slopPenalty;
		}
		if (submit && !input.feedback.strengths.trim()) {
			errors.strengths = 'Share at least one strength.';
		}
		if (submit && !input.feedback.improvements.trim()) {
			errors.improvements = 'Share at least one improvement.';
		}
		if (Object.keys(errors).length) return { ok: false, errors };

		const review: JudgeReview = {
			id: existing?.id ?? id('review'),
			judgeId,
			submissionId,
			status: submit ? 'submitted' : 'draft',
			scores,
			slopPenalty: input.slopPenalty,
			feedback: input.feedback,
			updatedAt: new Date().toISOString(),
			submittedAt: submit ? new Date().toISOString() : null
		};
		this.reviews = [...this.reviews.filter((entry) => entry.id !== review.id), review];
		if (submit) {
			const judge = this.judges.find((entry) => entry.id === judgeId);
			this.addAudit('review.submitted', `${judge?.name ?? 'A judge'} submitted a score.`);
		}
		this.persist();
		return { ok: true, message: submit ? 'Review submitted.' : 'Draft saved.' };
	}

	private participantsFor(entries: ResultEntry[], awards: ResultAward[]): ResultParticipant[] {
		const releasedTeamIds = new Set(entries.map((entry) => entry.teamId));
		return this.registrants
			.filter((registrant) => registrant.teamId !== null && releasedTeamIds.has(registrant.teamId))
			.map((registrant) => {
				const teamId = registrant.teamId as string;
				const team = this.teams.find((entry) => entry.id === teamId);
				const teamAwards = awards.filter((award) => award.teamId === teamId);
				return {
					registrantId: registrant.id,
					name: registrant.name,
					teamId,
					teamName: team?.name ?? 'Unknown team',
					award: teamAwards.length ? participantAward(teamAwards) : 'participation'
				};
			});
	}

	private firstPlaceAwards(entries: ResultEntry[]): ResultAward[] {
		const winners = entries.filter((entry) => entry.rank === 1);
		return winners.map((entry) => ({
			kind: 'first-place',
			label: winners.length > 1 ? 'Joint first place' : 'First place',
			source: 'ranking',
			teamId: entry.teamId,
			teamName: entry.teamName,
			submissionId: entry.submissionId,
			joint: winners.length > 1,
			publicConsent: false
		}));
	}

	private resultLinksForEntries(
		releaseId: string,
		entries: ResultEntry[],
		createdAt: string,
		expiresAt: string
	): ResultAccessLink[] {
		const seen = new SvelteSet<string>();
		return entries.map((entry) => {
			let token = resultToken();
			while (seen.has(token)) token = resultToken();
			seen.add(token);
			return {
				id: id('result-link'),
				token,
				teamId: entry.teamId,
				releaseId,
				createdAt,
				expiresAt,
				revokedAt: null
			};
		});
	}

	private withAwards(release: ResultRelease, awards: ResultAward[]): ResultRelease {
		const entries = release.entries.map((entry) => ({
			...entry,
			awards: awards.filter((award) => award.teamId === entry.teamId)
		}));
		const participants = release.participants.length
			? release.participants.map((participant) => {
					const teamAwards = awards.filter((award) => award.teamId === participant.teamId);
					return {
						...participant,
						award: teamAwards.length ? participantAward(teamAwards) : ('participation' as const)
					};
				})
			: this.participantsFor(entries, awards);
		return {
			...release,
			entries,
			awards,
			participants,
			publicWinners: awards.some((award) => award.publicConsent)
		};
	}

	releaseResults(): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (this.resultRelease) return { ok: false, message: 'Results have already been released.' };
		const requiredJudges = activeJudges(this.judges);
		if (!requiredJudges.length) return { ok: false, message: 'No active judges are available.' };
		if (!this.submissions.length)
			return { ok: false, message: 'There are no submissions to release.' };

		const missing = this.submissions.flatMap((submission) =>
			requiredJudges
				.filter(
					(judge) =>
						!this.reviews.some(
							(review) =>
								review.judgeId === judge.id &&
								review.submissionId === submission.id &&
								review.status === 'submitted'
						)
				)
				.map((judge) => ({ submission, judge }))
		);
		if (missing.length) {
			return {
				ok: false,
				message: `${missing.length} required ${missing.length === 1 ? 'review is' : 'reviews are'} still missing.`
			};
		}

		const activeJudgeIds = new Set(requiredJudges.map((judge) => judge.id));
		const unscoredEntries = this.submissions.map((submission) => {
			const team = this.teams.find((entry) => entry.id === submission.teamId);
			const submissionReviews = this.reviews.filter(
				(review) =>
					review.submissionId === submission.id &&
					review.status === 'submitted' &&
					activeJudgeIds.has(review.judgeId)
			);
			const totals = submissionReviews.map(
				(review) => scoreBreakdown(review.scores, review.slopPenalty, submission.projectType).final
			);
			const averageScore =
				Math.round((totals.reduce((sum, score) => sum + score, 0) / totals.length) * 100) / 100;
			const feedback = submissionReviews.map((review) => ({ ...review.feedback }));
			return {
				submissionId: submission.id,
				teamId: submission.teamId,
				teamName: team?.name ?? 'Unknown team',
				projectName: submission.projectName,
				projectType: submission.projectType,
				averageScore,
				normalizedScore: normalizedScore(averageScore, submission.projectType),
				reviewCount: totals.length,
				rank: 0,
				feedback,
				awards: [],
				summary: combineFeedback(feedback)
			};
		});
		const rankedEntries = rankEntries(unscoredEntries) as ResultEntry[];
		const firstPlaceAwards = this.firstPlaceAwards(rankedEntries);
		const entries = rankedEntries.map((entry) => ({
			...entry,
			awards: firstPlaceAwards.filter((award) => award.teamId === entry.teamId)
		}));

		const now = new Date();
		const releaseId = id('results');
		const createdAt = now.toISOString();
		const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
		const resultAccessLinks = this.resultLinksForEntries(releaseId, entries, createdAt, expiresAt);
		const release: ResultRelease = {
			id: releaseId,
			releasedAt: createdAt,
			entries,
			awards: firstPlaceAwards,
			participants: this.participantsFor(entries, firstPlaceAwards),
			publicWinners: false
		};

		this.resultRelease = release;
		this.resultAccessLinks = resultAccessLinks;
		this.certificates = [];
		this.event = { ...this.event, submissionsOpen: false };
		this.addAudit('results.released', 'Final results and feedback released to teams.');
		this.persist();
		this.issueCertificates();
		return { ok: true, message: 'Results and feedback released.' };
	}

	setAudienceChoice(teamId: string | null): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (!this.resultRelease) return { ok: false, message: 'Release results first.' };
		const release = this.resultRelease;
		const firstPlace = release.awards.filter((award) => award.kind === 'first-place');
		const existingAudience = release.awards.find((award) => award.kind === 'audience-choice');
		let awards = firstPlace;
		if (teamId) {
			const entry = release.entries.find((entry) => entry.teamId === teamId);
			if (!entry) return { ok: false, message: 'Select a team with a released submission.' };
			awards = [
				...firstPlace,
				{
					kind: 'audience-choice',
					label: 'Audience choice',
					source: 'manual',
					teamId,
					teamName: entry.teamName,
					submissionId: entry.submissionId,
					joint: false,
					publicConsent:
						existingAudience?.teamId === teamId ? existingAudience.publicConsent : false
				}
			];
		}
		this.resultRelease = this.withAwards(release, awards);
		this.addAudit(
			'results.audience_choice',
			teamId
				? `Audience choice recorded for ${awards.at(-1)?.teamName}.`
				: 'Audience choice cleared.'
		);
		this.persist();
		this.issueCertificates();
		return {
			ok: true,
			message: teamId ? 'Audience choice recorded.' : 'Audience award cleared.'
		};
	}

	setPublicShowcaseConsent(teamId: string, publicConsent: boolean): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (!this.resultRelease) return { ok: false, message: 'Release results first.' };
		const release = this.resultRelease;
		const hasPublicAward = release.awards.some(
			(award) =>
				award.teamId === teamId &&
				(award.kind === 'first-place' || award.kind === 'audience-choice')
		);
		if (!hasPublicAward) {
			return { ok: false, message: 'This team has no first place or Audience Choice award.' };
		}
		const awards = release.awards.map((award) =>
			award.teamId === teamId && (award.kind === 'first-place' || award.kind === 'audience-choice')
				? { ...award, publicConsent }
				: award
		);
		this.resultRelease = this.withAwards(release, awards);
		this.addAudit(
			'results.public_consent',
			`${publicConsent ? 'Approved' : 'Removed'} public showcase for ${awards.find((award) => award.teamId === teamId)?.teamName ?? teamId}.`
		);
		this.persist();
		return {
			ok: true,
			message: publicConsent ? 'Public showcase approved.' : 'Public showcase consent removed.'
		};
	}

	issueCertificates(): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (!this.resultRelease) return { ok: false, message: 'Release results first.' };
		const release = this.resultRelease;
		if (!release.entries.length) {
			return { ok: false, message: 'There are no released projects to certify.' };
		}

		const issued = new SvelteMap<string, Certificate>();
		for (const certificate of this.certificates) {
			if (certificate.status === 'issued') issued.set(certificate.teamId, certificate);
		}
		const eventDates = `${formatEventDate(this.event.buildStart, this.event.timezone)} – ${formatEventDate(this.event.buildEnd, this.event.timezone)}`;
		const issuedAt = new Date().toISOString();
		const usedReferences = new SvelteSet(
			this.certificates.map((certificate) => certificate.reference)
		);
		let created = 0;
		let updated = 0;

		for (const entry of release.entries) {
			const teamAwards = release.awards.filter((award) => award.teamId === entry.teamId);
			const awardKind = (
				teamAwards.length ? participantAward(teamAwards) : 'participation'
			) as CertificateAwardKind;
			const joint = teamAwards.some((award) => award.kind === 'first-place' && award.joint);
			const awardLabel = certificateAwardLabel(awardKind, joint);
			const members = this.registrants
				.filter((registrant) => registrant.teamId === entry.teamId)
				.map((registrant) => registrant.name)
				.sort((a, b) => a.localeCompare(b));
			if (!members.length) continue;

			const existing = issued.get(entry.teamId);
			if (
				existing &&
				existing.awardKind === awardKind &&
				existing.joint === joint &&
				existing.projectName === entry.projectName &&
				existing.members.join('|') === members.join('|')
			) {
				continue;
			}

			let reference = createCertificateReference(awardKind);
			while (usedReferences.has(reference)) reference = createCertificateReference(awardKind);
			usedReferences.add(reference);

			const certificate: Certificate = {
				id: existing?.id ?? id('certificate'),
				reference,
				awardKind,
				awardLabel,
				joint,
				teamId: entry.teamId,
				teamName: entry.teamName,
				projectName: entry.projectName,
				members,
				eventName: this.event.name,
				eventDates,
				issuedAt: existing?.issuedAt ?? issuedAt,
				status: 'issued'
			};
			issued.set(entry.teamId, certificate);
			if (existing) updated += 1;
			else created += 1;
		}

		this.certificates = [
			...this.certificates.filter((certificate) => certificate.status === 'revoked'),
			...issued.values()
		];
		this.addAudit(
			'certificates.issued',
			`${created} certificate${created === 1 ? '' : 's'} issued, ${updated} updated.`
		);
		this.persist();
		return {
			ok: true,
			message: `${created} certificate${created === 1 ? '' : 's'} issued${updated ? `, ${updated} updated` : ''}.`
		};
	}

	revokeCertificate(certificateId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const certificate = this.certificates.find((entry) => entry.id === certificateId);
		if (!certificate) return { ok: false, message: 'Certificate not found.' };
		if (certificate.status === 'revoked') {
			return { ok: false, message: 'This certificate is already revoked.' };
		}
		this.certificates = this.certificates.map((entry) =>
			entry.id === certificateId ? { ...entry, status: 'revoked' } : entry
		);
		this.addAudit(
			'certificate.revoked',
			`Certificate ${certificate.reference} for ${certificate.teamName} revoked.`
		);
		this.persist();
		return { ok: true, message: 'Certificate revoked.' };
	}

	revokeResultLink(linkId: string): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		const link = this.resultAccessLinks.find((entry) => entry.id === linkId);
		if (!link) return { ok: false, message: 'Results link not found.' };
		if (link.revokedAt) return { ok: false, message: 'This results link is already revoked.' };
		this.resultAccessLinks = this.resultAccessLinks.map((entry) =>
			entry.id === linkId ? { ...entry, revokedAt: new Date().toISOString() } : entry
		);
		this.addAudit('results.link_revoked', 'A private team results link was revoked.', link.teamId);
		this.persist();
		return { ok: true, message: 'Private results link revoked.' };
	}

	resolveTeamResult(token: string): TeamResultView {
		this.syncFromStorage();
		const workspace = this.events.find((entry) =>
			entry.resultAccessLinks.some((link) => link.token === token)
		);
		const link = workspace?.resultAccessLinks.find((entry) => entry.token === token) ?? null;
		const base: TeamResultView = {
			state: 'unknown',
			team: null,
			release: workspace?.resultRelease ?? null,
			link,
			entry: null,
			awards: [],
			summary: null,
			participants: [],
			certificates: []
		};
		if (!workspace || !link) return base;
		const linkState = resultLinkState(link);
		if (linkState !== 'ok') return { ...base, state: linkState };
		const release = workspace.resultRelease;
		if (!release || release.id !== link.releaseId) return { ...base, state: 'not-released' };
		const team = workspace.teams.find((entry) => entry.id === link.teamId) ?? null;
		const entry = release.entries.find((entry) => entry.teamId === link.teamId) ?? null;
		if (!team || !entry) return { ...base, state: 'no-result', team, release };
		const awards = release.awards.filter((award) => award.teamId === team.id);
		const participants = release.participants.filter(
			(participant) => participant.teamId === team.id
		);
		const certificates = workspace.certificates.filter(
			(certificate) => certificate.teamId === team.id
		);
		return {
			state: 'ok',
			team,
			release,
			link,
			entry,
			awards,
			summary: entry.summary ?? combineFeedback(entry.feedback),
			participants,
			certificates
		};
	}

	sendResultsEmail(teamId: string, eventId = this.activeEventId): ActionResult {
		this.syncFromStorage();
		const workspace = this.events.find((entry) => entry.id === eventId);
		if (!workspace) return { ok: false, message: 'Event not found.' };
		const release = workspace.resultRelease;
		if (!release) return { ok: false, message: 'Approve results first.' };
		if (!release.awards.some((award) => award.kind === 'audience-choice')) {
			return { ok: false, message: 'Record Audience Choice before sending results emails.' };
		}
		const entry = release.entries.find((item) => item.teamId === teamId);
		if (!entry) return { ok: false, message: 'No released result for this team.' };
		const link = workspace.resultAccessLinks.find(
			(item) => item.teamId === teamId && !item.revokedAt
		);
		if (!link) return { ok: false, message: 'This team has no active private results link.' };
		const recipients = workspace.registrants.filter((registrant) => registrant.teamId === teamId);
		if (!recipients.length) return { ok: false, message: 'This team has no recipients.' };
		const template = this.emailTemplates.find(
			(entryTemplate) => entryTemplate.id === 'template-feedback-released'
		);
		if (!template) return { ok: false, message: 'The results email template is missing.' };

		const origin = browser ? window.location.origin : '';
		const resultsUrl = `${origin}/results/${link.token}`;
		const deliveries = recipients.map((recipient) => ({
			name: recipient.name,
			email: recipient.email,
			link: resultsUrl,
			...this.renderEmail(template.subject, template.body, recipient, resultsUrl, workspace)
		}));
		const rendered = deliveries[0];
		workspace.emailSends = [
			{
				id: id('email'),
				templateId: template.id,
				templateName: template.name,
				subject: rendered.subject,
				body: rendered.body,
				audienceLabel: `${entry.teamName} results`,
				recipients: recipients.map((recipient) => recipient.email),
				deliveries,
				status: 'recorded',
				trigger: 'feedback-released',
				teamId,
				createdAt: new Date().toISOString()
			},
			...workspace.emailSends
		];
		this.addAuditTo(
			workspace,
			'email.results_sent',
			`Results email recorded for ${entry.teamName}.`,
			teamId
		);
		this.persist();
		return {
			ok: true,
			message: `Results email recorded for ${entry.teamName}. No message was delivered.`
		};
	}

	sendAllResultsEmails(eventId = this.activeEventId): ActionResult {
		this.syncFromStorage();
		const workspace = this.events.find((entry) => entry.id === eventId);
		if (!workspace) return { ok: false, message: 'Event not found.' };
		const release = workspace.resultRelease;
		if (!release) return { ok: false, message: 'Approve results first.' };
		if (!release.awards.some((award) => award.kind === 'audience-choice')) {
			return { ok: false, message: 'Record Audience Choice before sending results emails.' };
		}
		const alreadySent = new SvelteSet(
			workspace.emailSends
				.filter((send) => send.trigger === 'feedback-released' && send.teamId)
				.map((send) => send.teamId as string)
		);
		const pending = release.entries.filter((entry) => !alreadySent.has(entry.teamId));
		if (!pending.length) {
			return { ok: false, message: 'Every team has already had a results email recorded.' };
		}

		let sent = 0;
		let failed = 0;
		for (const entry of pending) {
			const result = this.sendResultsEmail(entry.teamId, workspace.id);
			if (result.ok) sent += 1;
			else failed += 1;
		}
		return {
			ok: sent > 0,
			message: `${sent} results ${sent === 1 ? 'email' : 'emails'} recorded${
				failed ? `, ${failed} could not be recorded` : ''
			}. No messages were delivered.`
		};
	}

	sendKickoffEmail(): ActionResult {
		this.syncFromStorage();
		const locked = this.assertMutable();
		if (locked) return locked;
		if (this.event.lifecycle !== 'progress') {
			return {
				ok: false,
				message: 'The kickoff email can only be recorded while the event is in progress.'
			};
		}
		return this.recordEmailSend({
			templateId: 'template-kickoff-rules',
			audience: { kind: 'all' },
			trigger: 'kickoff'
		});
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
		this.syncFromStorage();
		this.adminSession = null;
		this.demoAccess = null;
		this.persist();
	}
}

export const buildWeek = new MockBuildWeekService();

export function computeJudgeBreakdown(
	scores: CriteriaScores | undefined,
	slopPenalty: number,
	projectType: ProjectType
) {
	return scoreBreakdown(scores ?? emptyScores(), slopPenalty, projectType);
}

export {
	CRITERIA_MAX,
	PROJECT_CAPS,
	RUBRIC,
	SLOP_MAX,
	emptyScores,
	scoreBreakdown,
	validateScores
};
