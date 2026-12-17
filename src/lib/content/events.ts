import type { EventConfig, PublicEventState } from '#lib/types.js';
import { formatEventDate, formatEventDateTime } from '#lib/utils/format.js';

export interface EventPanelCopy {
	heading: string;
	explanation: string;
	action: 'register' | 'access' | 'none';
}

export interface EventPageCopy {
	status: string;
	headline: string;
	introduction: string;
	duration: string;
	dates: string;
	scope: string;
	guidance: string;
	signature: string;
	filename: string;
	panel: EventPanelCopy;
}

const copy: Record<PublicEventState, Omit<EventPageCopy, 'dates'>> = {
	open: {
		status: '● REGISTRATION OPEN',
		headline: 'ONE WEEK.\nPLAN.\n BUILD.\nSHIP_',
		introduction:
			'A community software engineering hackathon.\nBring an idea, share what you know, and build something together.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Have a team? Enter together.\nComing without a team? We’ll match you with one.',
		signature: '// less watching. more making.',
		filename: 'register.new',
		panel: {
			heading: 'Join the build',
			explanation: "Enter with a team or we'll match you with one.",
			action: 'register'
		}
	},
	upcoming: {
		status: '○ NEXT BUILD / COMING SOON',
		headline: 'NEXT BUILD.\nCOMING\nSOON_',
		introduction:
			'A week to build something of your own, together. The next Build Week is on its way.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Join with your team or ask to be matched\nwhen registration opens.',
		signature: '// waiting for the next build',
		filename: 'event.pending',
		panel: {
			heading: 'The next build starts in',
			explanation:
				'Dates and registration details will appear here when the next event is announced.',
			action: 'none'
		}
	},
	complete: {
		status: '● BUILD COMPLETE',
		headline: 'THAT’S\nA WRAP_',
		introduction:
			'This Build Week has finished. Explore the projects, feedback and winners preserved in the event archive.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance:
			'Browse the winners archive to see what the community built.\nEvery team keeps ownership of its project.',
		signature: '// until the next build',
		filename: 'event.complete',
		panel: {
			heading: 'Event complete',
			explanation: 'Results are approved and archived. Explore the winners from this event.',
			action: 'none'
		}
	},
	progress: {
		status: '● BUILD IN PROGRESS',
		headline: 'HACK WEEK\nIS IN\nPROGRESS_',
		introduction:
			'The community is building. Registration is closed for this event. Already on a team? Keep building and submit your project when it’s ready.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Build freely. Share what you’ve made.\nOne submission per team.',
		signature: '// build. collaborate. ship.',
		filename: 'event.running',
		panel: {
			heading: 'Already registered?',
			explanation: 'Use the email address you registered with to access your team’s submission.',
			action: 'access'
		}
	},
	tba: {
		status: '○ EVENT TO BE ANNOUNCED',
		headline: 'NEXT BUILD.\nCOMING\nSOON_',
		introduction:
			'A week to build something of your own, together. The next community hackathon hasn’t been announced yet.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Join with your team or come solo\nwhen registration opens.',
		signature: '// waiting for the next build',
		filename: 'event.pending',
		panel: {
			heading: 'No event scheduled yet',
			explanation:
				'Dates and registration details will appear here when the next event is announced.',
			action: 'none'
		}
	}
};

export const pendingBuild: EventPageCopy = {
	...copy.tba,
	dates: 'build.dates     =  to be announced'
};

export function resolvePublicState(event: EventConfig): PublicEventState {
	if (event.completedAt) return 'complete';
	if (event.lifecycle === 'tba') return 'tba';
	if (event.registrationState === 'open') return 'open';
	if (event.lifecycle === 'progress') return 'progress';
	return 'upcoming';
}

export function eventCopy(
	event: EventConfig,
	state: PublicEventState = resolvePublicState(event)
): EventPageCopy {
	const base = copy[state];
	const date = formatEventDate(event.buildStart, event.timezone);
	const end = formatEventDate(event.buildEnd, event.timezone);
	const dateLine =
		state === 'open'
			? `build.start_date     =  ${date}`
			: state === 'upcoming'
				? `build.starts    =  ${date}`
				: state === 'progress'
					? 'registration    =  closed'
					: state === 'complete'
						? `build.event_dates     =  ${date} – ${end}`
						: pendingBuild.dates;

	return {
		...base,
		dates: dateLine,
		panel: {
			...base.panel,
			heading:
				state === 'upcoming' && !event.buildStart ? 'No event scheduled yet' : base.panel.heading,
			explanation:
				state === 'upcoming' && event.buildStart
					? `Kickoff: ${formatEventDateTime(event.buildStart, event.timezone)} (${event.timezone})`
					: base.panel.explanation
		}
	};
}
