import type {
	ActionResult,
	EventConfig,
	EventWorkspace,
	IndividualRegistrationInput,
	ParticipantProfile,
	RegistrationResult,
	RegistrationState,
	TeamMemberInput,
	WholeTeamRegistrationInput
} from '#lib/types.js';

export type EventDetails = Pick<EventConfig, 'name' | 'buildStart' | 'buildEnd' | 'timezone'> & {
	registrationOpens?: string;
};
type EventDateCommand = Omit<EventDetails, 'timezone'>;
export type RegistrationSchedule = {
	published: boolean;
	opensAt: string | null;
	mode: RegistrationState;
};

export type ManagementEvent = Pick<
	EventWorkspace,
	'id' | 'event' | 'completedAt' | 'teams' | 'registrants' | 'submissions' | 'reviews'
> & { schedule?: RegistrationSchedule };

type Result<T = ActionResult> = T | Promise<T>;

export interface EventManagement {
	readonly events: ManagementEvent[];
	readonly activeEventId: string;
	createEvent(input: EventDetails): Result<ActionResult>;
	switchEvent(eventId: string): Result<ActionResult>;
}

export interface RosterManagement {
	readonly event: EventConfig;
	readonly teams: ManagementEvent['teams'];
	readonly registrants: ManagementEvent['registrants'];
	readonly submissions: ManagementEvent['submissions'];
	createTeam(name: string, origin?: 'organiser'): Result<RegistrationResult>;
	assignRegistrant(registrantId: string, teamId: string): Result;
	unassignRegistrant(registrantId: string): Result;
	removeRegistrant(registrantId: string): Result;
}

export type RegistrationReceipt = RegistrationResult & { teamName?: string };
export type TeamRegistrationReceipt = RegistrationReceipt & {
	teamCode?: string;
	members?: TeamMemberInput[];
};

export interface Registration {
	registerIndividual: (input: IndividualRegistrationInput) => Result<RegistrationReceipt>;
	registerWholeTeam: (input: WholeTeamRegistrationInput) => Result<TeamRegistrationReceipt>;
}

export interface AdminWorkspace {
	events: ManagementEvent[];
	activeEvent: ManagementEvent | null;
	profiles: ParticipantProfile[];
}

export type ManagementCommand =
	| { kind: 'createEvent'; details: EventDateCommand }
	| { kind: 'switchEvent'; eventId: string }
	| { kind: 'updateEvent'; eventId: string; details: EventDateCommand }
	| { kind: 'setRegistrationOpen'; eventId: string; open: boolean }
	| { kind: 'publishEvent'; eventId: string }
	| { kind: 'useRegistrationSchedule'; eventId: string }
	| { kind: 'createTeam'; eventId: string; name: string }
	| { kind: 'assignRegistrant'; eventId: string; registrantId: string; teamId: string }
	| { kind: 'unassignRegistrant' | 'removeRegistrant'; eventId: string; registrantId: string };

export type RegistrationCommand =
	| { kind: 'individual'; eventId: string; input: IndividualRegistrationInput }
	| { kind: 'wholeTeam'; eventId: string; input: WholeTeamRegistrationInput };
