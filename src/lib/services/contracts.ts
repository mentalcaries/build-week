import type {
	AccessLinkResult,
	ActionResult,
	BuildWeekData,
	CriteriaScores,
	EmailAudience,
	EventConfig,
	EventWorkspace,
	IndividualRegistrationInput,
	Judge,
	ParticipantAccessLink,
	ParticipantProfile,
	ProjectType,
	PublicEventState,
	PublicWinnerEvent,
	RecordEmailInput,
	RegistrationResult,
	ReviewInput,
	SaveEmailInput,
	SubmissionDraft,
	TeamOrigin,
	TeamResultView,
	WholeTeamRegistrationInput
} from '#lib/types.js';

export interface BuildWeekService extends BuildWeekData {
	events: EventWorkspace[];
	activeEventId: string;
	initialize(): void;
	syncFromStorage(): void;
	reset(): void;
	switchEvent(eventId: string): ActionResult;
	markEventComplete(): ActionResult;
	createEvent(input: {
		name: string;
		buildStart: string;
		buildEnd: string;
		timezone: string;
	}): ActionResult & { eventId?: string };
	historicalParticipants(): ParticipantProfile[];
	publicWinnerEvents(): PublicWinnerEvent[];
	setPublicPreview(state: PublicEventState): void;
	updateEvent(values: Pick<EventConfig, 'name' | 'buildStart' | 'buildEnd' | 'timezone'>): void;
	setRegistrationOpen(open: boolean): void;
	setSubmissionsOpen(open: boolean): void;
	registerIndividual(input: IndividualRegistrationInput): RegistrationResult;
	registerWholeTeam(input: WholeTeamRegistrationInput): RegistrationResult;
	requestParticipantLink(email: string): AccessLinkResult;
	getParticipantAccessLink(token: string): ParticipantAccessLink | null;
	redeemParticipantAccessLink(token: string): AccessLinkResult;
	createTeam(name: string, origin?: TeamOrigin): RegistrationResult;
	assignRegistrant(registrantId: string, teamId: string): ActionResult;
	unassignRegistrant(registrantId: string): ActionResult;
	removeRegistrant(registrantId: string): ActionResult;
	saveDraft(draft: Omit<SubmissionDraft, 'updatedAt'>): ActionResult;
	submitProject(teamId: string, submittedBy: string, submittedByRegistrantId: string): ActionResult;
	saveEmailTemplate(input: SaveEmailInput): ActionResult;
	recordEmailSend(input: RecordEmailInput): ActionResult;
	requestJudgeAccess(email: string): Judge | null;
	acceptJudgeInvite(token: string): ActionResult;
	signOutJudge(): void;
	inviteJudge(name: string, email: string): RegistrationResult;
	revokeJudge(judgeId: string): ActionResult;
	saveReview(
		judgeId: string,
		submissionId: string,
		input: ReviewInput,
		submit: boolean
	): ActionResult;
	releaseResults(): ActionResult;
	setAudienceChoice(teamId: string | null): ActionResult;
	setPublicShowcaseConsent(teamId: string, publicConsent: boolean): ActionResult;
	issueCertificates(): ActionResult;
	revokeCertificate(certificateId: string): ActionResult;
	revokeResultLink(linkId: string): ActionResult;
	sendResultsEmail(teamId: string, eventId?: string): ActionResult;
	sendAllResultsEmails(eventId?: string): ActionResult;
	resolveTeamResult(token: string): TeamResultView;
	sendKickoffEmail(): ActionResult;
	signInAdmin(email: string): ActionResult;
	signOutAdmin(): void;
}

export type { EmailAudience, CriteriaScores, ProjectType };
