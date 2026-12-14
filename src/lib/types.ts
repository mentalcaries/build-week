export type EventLifecycle = 'upcoming' | 'progress' | 'tba';
export type RegistrationState = 'not_open' | 'open' | 'closed';
export type PublicEventState = 'open' | 'upcoming' | 'progress' | 'tba' | 'complete';
export type EntryType = 'solo' | 'individual-team';
export type RegistrationSource = 'individual' | 'team-captain';
export type TeamOrigin = 'self-organised' | 'organiser';
export type TeamConsentStatus = 'not_required' | 'pending' | 'granted' | 'declined';
export type ProjectType = 'frontend-only' | 'full-stack';
export type JudgeStatus = 'invited' | 'active' | 'revoked';
export type ReviewStatus = 'draft' | 'submitted';
export type ReviewCriterionKey =
	| 'creativity'
	| 'functionality'
	| 'engineering'
	| 'uiUx'
	| 'frontendDeployment'
	| 'backendDeployment';

export interface EventConfig {
	name: string;
	lifecycle: EventLifecycle;
	registrationState: RegistrationState;
	buildStart: string;
	buildEnd: string;
	timezone: string;
	submissionsOpen: boolean;
	rulesVersion: string;
	completedAt: string | null;
}

export interface Team {
	id: string;
	name: string;
	code: string;
	origin: TeamOrigin;
	captainId: string | null;
	maxMembers: number;
	consentStatus: TeamConsentStatus;
	createdAt: string;
}

export interface Registrant {
	id: string;
	name: string;
	email: string;
	entryType: EntryType | 'team-member';
	teamId: string | null;
	source: RegistrationSource;
	registeredAt: string;
}

export interface DemoAccess {
	registrantId: string | null;
	name: string;
	email: string;
	teamId: string | null;
}

export interface ParticipantAccessLink {
	id: string;
	token: string;
	registrantId: string;
	name: string;
	email: string;
	teamId: string | null;
	usedAt: string | null;
	expiresAt: string;
	createdAt: string;
}

export interface AccessLinkResult extends ActionResult {
	token?: string;
}

export interface CommitSnapshot {
	repositoryUrl: string;
	defaultBranch: string;
	commitSha: string;
	committedAt: string;
}

export interface Submission {
	id: string;
	teamId: string;
	submittedBy: string;
	projectName: string;
	projectType: ProjectType;
	appUrl: string;
	backendUrl: string | null;
	repositories: string[];
	about: string;
	challenge: string;
	videoUrl: string;
	submittedAt: string;
	commitCapture: 'pending' | 'demo';
	commitSnapshot: CommitSnapshot[];
}

export interface SubmissionDraft {
	teamId: string;
	projectName: string;
	projectType: ProjectType;
	appUrl: string;
	backendUrl: string;
	repositories: string[];
	about: string;
	challenge: string;
	videoUrl: string;
	updatedAt: string;
}

export interface AdminSession {
	email: string;
	signedInAt: string;
}

export interface Judge {
	id: string;
	name: string;
	email: string;
	status: JudgeStatus;
	inviteToken: string;
	invitedAt: string;
	activatedAt: string | null;
}

export interface JudgeSession {
	judgeId: string;
	signedInAt: string;
}

export type CriteriaScores = Record<ReviewCriterionKey, number>;

export interface ReviewFeedback {
	strengths: string;
	improvements: string;
	overall: string;
}

export interface JudgeReview {
	id: string;
	judgeId: string;
	submissionId: string;
	status: ReviewStatus;
	scores: CriteriaScores;
	slopPenalty: number;
	feedback: ReviewFeedback;
	updatedAt: string;
	submittedAt: string | null;
}

export interface CombinedFeedbackItem {
	text: string;
	mentions: number;
}

export interface CombinedFeedback {
	strengths: CombinedFeedbackItem[];
	improvements: CombinedFeedbackItem[];
	overall: CombinedFeedbackItem[];
}

export type ResultAwardKind = 'first-place' | 'audience-choice' | 'participation';
export type CertificateAwardKind = ResultAwardKind | 'first-place+audience-choice';

export interface ResultAward {
	kind: ResultAwardKind;
	label: string;
	source: 'ranking' | 'manual' | 'derived';
	teamId: string;
	teamName: string;
	submissionId: string;
	joint: boolean;
	publicConsent: boolean;
}

export interface ResultParticipant {
	registrantId: string;
	name: string;
	teamId: string;
	teamName: string;
	award: ResultAwardKind | 'first-place+audience-choice' | 'none';
}

export interface Certificate {
	id: string;
	reference: string;
	awardKind: CertificateAwardKind;
	awardLabel: string;
	joint: boolean;
	teamId: string;
	teamName: string;
	projectName: string;
	members: string[];
	eventName: string;
	eventDates: string;
	issuedAt: string;
	status: 'issued' | 'revoked';
}

export interface ResultAccessLink {
	id: string;
	token: string;
	teamId: string;
	releaseId: string;
	createdAt: string;
	expiresAt: string;
	revokedAt: string | null;
}

export interface ResultEntry {
	submissionId: string;
	teamId: string;
	teamName: string;
	projectName: string;
	projectType: ProjectType;
	averageScore: number;
	normalizedScore: number;
	reviewCount: number;
	rank: number;
	feedback: ReviewFeedback[];
	awards: ResultAward[];
	summary: CombinedFeedback;
}

export interface ResultRelease {
	id: string;
	releasedAt: string;
	entries: ResultEntry[];
	awards: ResultAward[];
	participants: ResultParticipant[];
	publicWinners: boolean;
}

export type TeamResultState =
	'ok' | 'unknown' | 'expired' | 'revoked' | 'not-released' | 'no-result';

export interface TeamResultView {
	state: TeamResultState;
	team: Team | null;
	release: ResultRelease | null;
	link: ResultAccessLink | null;
	entry: ResultEntry | null;
	awards: ResultAward[];
	summary: CombinedFeedback | null;
	participants: ResultParticipant[];
	certificates: Certificate[];
}

export type EmailCategory = 'registration' | 'team' | 'submission' | 'event' | 'results' | 'custom';

export interface EmailTemplate {
	id: string;
	name: string;
	category: EmailCategory;
	subject: string;
	body: string;
	updatedAt: string;
}

export interface RenderedEmail {
	name: string;
	email: string;
	subject: string;
	body: string;
	link?: string;
}

export interface EmailSend {
	id: string;
	templateId: string;
	templateName: string;
	subject: string;
	body: string;
	audienceLabel: string;
	recipients: string[];
	deliveries: RenderedEmail[];
	status: 'recorded';
	trigger: 'manual' | 'kickoff' | 'feedback-released';
	teamId?: string | null;
	createdAt: string;
}

export interface AuditEvent {
	id: string;
	eventId: string;
	actor: string;
	action: string;
	summary: string;
	teamId: string | null;
	createdAt: string;
}

export interface ActionResult {
	ok: boolean;
	errors?: Record<string, string>;
	message?: string;
}

export interface IndividualRegistrationInput {
	name: string;
	email: string;
	entryType: EntryType;
	teamName?: string;
}

export interface TeamMemberInput {
	name: string;
	email: string;
}

export interface WholeTeamRegistrationInput {
	teamName: string;
	captain: TeamMemberInput;
	members: TeamMemberInput[];
}

export interface RegistrationResult extends ActionResult {
	teamId?: string;
}

export interface EmailAudience {
	kind: 'all' | 'registrant' | 'team';
	id?: string;
}

export interface SaveEmailInput {
	id?: string;
	name: string;
	category: EmailCategory;
	subject: string;
	body: string;
}

export interface RecordEmailInput {
	templateId: string;
	audience: EmailAudience;
	trigger?: EmailSend['trigger'];
}

export interface ReviewInput {
	scores: CriteriaScores;
	slopPenalty: number;
	feedback: ReviewFeedback;
}

export interface BuildWeekData {
	event: EventConfig;
	teams: Team[];
	registrants: Registrant[];
	submissions: Submission[];
	drafts: SubmissionDraft[];
	adminSession: AdminSession | null;
	demoAccess: DemoAccess | null;
	participantAccessLinks: ParticipantAccessLink[];
	judges: Judge[];
	judgeSession: JudgeSession | null;
	reviews: JudgeReview[];
	emailTemplates: EmailTemplate[];
	emailSends: EmailSend[];
	resultRelease: ResultRelease | null;
	resultAccessLinks: ResultAccessLink[];
	certificates: Certificate[];
	auditEvents: AuditEvent[];
}

/** All records that belong to one Build Week event. */
export interface EventWorkspace {
	id: string;
	completedAt: string | null;
	event: EventConfig;
	teams: Team[];
	registrants: Registrant[];
	submissions: Submission[];
	drafts: SubmissionDraft[];
	participantAccessLinks: ParticipantAccessLink[];
	judges: Judge[];
	reviews: JudgeReview[];
	emailSends: EmailSend[];
	resultRelease: ResultRelease | null;
	resultAccessLinks: ResultAccessLink[];
	certificates: Certificate[];
	auditEvents: AuditEvent[];
}

/** Persisted frontend prototype data, with event-scoped workspaces. */
export interface PrototypeStore {
	version: 3;
	events: EventWorkspace[];
	activeEventId: string;
	adminSession: AdminSession | null;
	demoAccess: DemoAccess | null;
	judgeSession: JudgeSession | null;
	emailTemplates: EmailTemplate[];
}

export interface ParticipantEventHistory {
	eventId: string;
	eventName: string;
	eventStart: string;
	eventDates: string;
	teamId: string | null;
	teamName: string | null;
	projectName: string | null;
	status: 'registered' | 'teamed' | 'submitted';
	awards: string[];
}

export interface ParticipantProfile {
	name: string;
	email: string;
	events: ParticipantEventHistory[];
}

export interface PublicWinner {
	teamId: string;
	teamName: string;
	projectName: string;
	labels: string[];
	summary: string;
	appUrl: string;
	repositories: string[];
}

export interface PublicWinnerEvent {
	eventId: string;
	eventName: string;
	eventDates: string;
	releasedAt: string;
	winners: PublicWinner[];
}
