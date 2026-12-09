export type EventLifecycle = 'upcoming' | 'progress' | 'tba';
export type RegistrationState = 'not_open' | 'open' | 'closed';
export type PublicEventState = 'open' | 'upcoming' | 'progress' | 'tba';
export type EntryType = 'solo' | 'individual-team';
export type RegistrationSource = 'individual' | 'team-captain';

export interface EventConfig {
	name: string;
	lifecycle: EventLifecycle;
	registrationState: RegistrationState;
	buildStart: string;
	buildEnd: string;
	timezone: string;
	submissionsOpen: boolean;
}

export interface Team {
	id: string;
	name: string;
	code: string;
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

export interface Submission {
	id: string;
	teamId: string;
	submittedBy: string;
	appUrl: string;
	repositories: string[];
	about: string;
	challenge: string;
	videoUrl: string;
	submittedAt: string;
	commitCapture: 'pending' | 'demo';
}

export interface SubmissionDraft {
	teamId: string;
	appUrl: string;
	repositories: string[];
	about: string;
	challenge: string;
	videoUrl: string;
	updatedAt: string;
}

export interface Message {
	id: string;
	recipient: string;
	target: string;
	body: string;
	sentAt: string;
}

export interface AdminSession {
	email: string;
	signedInAt: string;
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

export interface BuildWeekData {
	event: EventConfig;
	teams: Team[];
	registrants: Registrant[];
	submissions: Submission[];
	drafts: SubmissionDraft[];
	messages: Message[];
	adminSession: AdminSession | null;
	demoAccess: DemoAccess | null;
}
