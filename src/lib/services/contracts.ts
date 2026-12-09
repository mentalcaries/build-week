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
	WholeTeamRegistrationInput
} from '#lib/types.js';

export interface BuildWeekService extends BuildWeekData {
	initialize(): void;
	syncFromStorage(): void;
	reset(): void;
	setPublicPreview(state: PublicEventState): void;
	updateEvent(values: Pick<EventConfig, 'name' | 'buildStart' | 'buildEnd' | 'timezone'>): void;
	setRegistrationOpen(open: boolean): void;
	setSubmissionsOpen(open: boolean): void;
	registerIndividual(input: IndividualRegistrationInput): RegistrationResult;
	registerWholeTeam(input: WholeTeamRegistrationInput): RegistrationResult;
	requestDemoAccess(email: string): DemoAccess;
	createTeam(name: string): ActionResult;
	assignRegistrant(registrantId: string, teamId: string): ActionResult;
	removeRegistrant(registrantId: string): ActionResult;
	saveDraft(draft: Omit<SubmissionDraft, 'updatedAt'>): ActionResult;
	submitProject(teamId: string, submittedBy: string): ActionResult;
	sendMessage(message: Omit<Message, 'id' | 'sentAt'>): ActionResult;
	signInAdmin(email: string): ActionResult;
	signOutAdmin(): void;
}
