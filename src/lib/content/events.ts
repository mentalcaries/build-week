import type { EventConfig, PublicEventState } from '#lib/types.js';
import { formatEventDate } from '#lib/utils/format.js';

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
		headline: 'ONE WEEK.\nBUILD YOUR\nOWN THING_',
		introduction:
			'A community software engineering hackathon.\nBring an idea, share what you know, and build something together.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Have a team? Enter together.\nComing solo? We’ll assemble a team for you.',
		signature: '// less watching. more making.',
		filename: 'register.new',
		panel: {
			heading: 'Join the build',
			explanation: 'No account needed. Register as a solo builder, or enter with your team.',
			action: 'register'
		}
	},
	upcoming: {
		status: '○ NEXT BUILD / SCHEDULED PREVIEW',
		headline: 'NEXT BUILD.\nCOMING\nSOON_',
		introduction:
			'A week to build something of your own, together. The next Build Week is on its way.',
		duration: 'build.duration  =  one week',
		scope: 'build.scope     =  your choice',
		guidance: 'Join with your team or come solo\nwhen registration opens.',
		signature: '// waiting for the next build',
		filename: 'event.pending',
		panel: {
			heading: 'The next build starts in',
			explanation: 'The countdown uses the build start date and time saved by the organiser.',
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
			explanation:
				'Registered team members can request a private submission link by email. No account or password needed.',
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

export function resolvePublicState(event: EventConfig): PublicEventState {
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
	const dateLine =
		state === 'open'
			? `build.dates     =  ${date}`
			: state === 'upcoming'
				? `build.starts    =  ${date}`
				: state === 'progress'
					? 'registration    =  closed'
					: 'build.dates     =  to be announced';

	return {
		...base,
		dates: dateLine,
		panel: {
			...base.panel,
			heading:
				state === 'upcoming' && !event.buildStart ? 'No event scheduled yet' : base.panel.heading,
			explanation:
				state === 'upcoming' && !event.buildStart
					? 'Dates and registration details will appear here when the next event is announced.'
					: base.panel.explanation
		}
	};
}
