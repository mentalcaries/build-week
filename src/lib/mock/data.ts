import type { BuildWeekData, CriteriaScores, EventWorkspace, JudgeReview } from '#lib/types.js';

function review(
	id: string,
	judgeId: string,
	scores: CriteriaScores,
	slopPenalty: number,
	feedback: JudgeReview['feedback']
): JudgeReview {
	return {
		id,
		judgeId,
		submissionId: 'submission-null-pointer',
		status: 'submitted',
		scores,
		slopPenalty,
		feedback,
		updatedAt: '2026-12-08T16:00:00.000Z',
		submittedAt: '2026-12-08T16:00:00.000Z'
	};
}

export const seedData: BuildWeekData = {
	event: {
		name: 'Build Week — Community build week',
		lifecycle: 'upcoming',
		registrationState: 'open',
		buildStart: '2027-01-11T17:00',
		buildEnd: '2027-01-18T17:00',
		timezone: 'UTC',
		submissionsOpen: true,
		rulesVersion: '1.0',
		completedAt: null
	},
	teams: [
		{
			id: 'team-byte-me',
			name: 'Byte Me',
			code: 'HS-BYTE-ME',
			origin: 'self-organised',
			captainId: 'reg-maya',
			maxMembers: 4,
			consentStatus: 'granted',
			createdAt: '2026-12-02T10:00:00.000Z'
		},
		{
			id: 'team-null-pointer',
			name: 'Null Pointer',
			code: 'HS-NULL-POINTER',
			origin: 'self-organised',
			captainId: 'reg-tomas',
			maxMembers: 4,
			consentStatus: 'pending',
			createdAt: '2026-12-03T14:30:00.000Z'
		},
		{
			id: 'team-orbit',
			name: 'Orbit',
			code: 'HS-ORBIT',
			origin: 'self-organised',
			captainId: 'reg-nadia',
			maxMembers: 4,
			consentStatus: 'pending',
			createdAt: '2026-12-04T11:00:00.000Z'
		}
	],
	registrants: [
		{
			id: 'reg-maya',
			name: 'Maya Okonkwo',
			email: 'maya@example.com',
			entryType: 'team-member',
			teamId: 'team-byte-me',
			source: 'individual',
			registeredAt: '2026-12-02T10:00:00.000Z'
		},
		{
			id: 'reg-tomas',
			name: 'Tomás Rivera',
			email: 'tomas@example.com',
			entryType: 'team-member',
			teamId: 'team-null-pointer',
			source: 'individual',
			registeredAt: '2026-12-03T14:30:00.000Z'
		},
		{
			id: 'reg-owen',
			name: 'Owen Clarke',
			email: 'owen@example.com',
			entryType: 'team-member',
			teamId: 'team-null-pointer',
			source: 'team-captain',
			registeredAt: '2026-12-03T14:32:00.000Z'
		},
		{
			id: 'reg-idris',
			name: 'Idris Bello',
			email: 'idris@example.com',
			entryType: 'solo',
			teamId: null,
			source: 'individual',
			registeredAt: '2026-12-04T08:45:00.000Z'
		},
		{
			id: 'reg-lena',
			name: 'Lena Fischer',
			email: 'lena@example.com',
			entryType: 'solo',
			teamId: null,
			source: 'individual',
			registeredAt: '2026-12-04T12:15:00.000Z'
		},
		{
			id: 'reg-sam',
			name: 'Sam Okafor',
			email: 'sam@example.com',
			entryType: 'solo',
			teamId: null,
			source: 'individual',
			registeredAt: '2026-12-05T09:10:00.000Z'
		},
		{
			id: 'reg-ines',
			name: 'Inês Martins',
			email: 'ines@example.com',
			entryType: 'team-member',
			teamId: 'team-byte-me',
			source: 'team-captain',
			registeredAt: '2026-12-02T10:02:00.000Z'
		},
		{
			id: 'reg-nadia',
			name: 'Nadia Petrov',
			email: 'nadia@example.com',
			entryType: 'team-member',
			teamId: 'team-orbit',
			source: 'individual',
			registeredAt: '2026-12-04T11:00:00.000Z'
		}
	],
	submissions: [
		{
			id: 'submission-null-pointer',
			teamId: 'team-null-pointer',
			submittedBy: 'Tomás Rivera',
			projectName: 'Issue Tracker',
			projectType: 'full-stack',
			appUrl: 'https://null-pointer.example.com',
			backendUrl: 'https://api.null-pointer.example.com',
			repositories: ['https://github.com/example/null-pointer'],
			about:
				'A collaborative issue tracker that helps small teams turn scattered feedback into a clear build plan.',
			challenge:
				'Keeping optimistic updates consistent across two clients was difficult. We introduced a small event queue and reconciled the server response before committing the local state.',
			videoUrl: 'https://youtube.com/watch?v=null-pointer-demo',
			submittedAt: '2026-12-07T15:30:00.000Z',
			commitCapture: 'demo',
			commitSnapshot: [
				{
					repositoryUrl: 'https://github.com/example/null-pointer',
					defaultBranch: 'main',
					commitSha: '4f1c2ae8d9210d4f6b01e7a55a2a7b0c3d48e991',
					committedAt: '2026-12-07T15:21:00.000Z'
				}
			]
		}
	],
	drafts: [],
	adminSession: null,
	demoAccess: null,
	participantAccessLinks: [],
	judges: [
		{
			id: 'judge-demo',
			name: 'Demo Judge',
			email: 'judge@example.com',
			status: 'active',
			inviteToken: 'judge-demo-link',
			invitedAt: '2026-12-03T09:00:00.000Z',
			activatedAt: '2026-12-03T09:15:00.000Z'
		},
		{
			id: 'judge-alex',
			name: 'Alex Rivera',
			email: 'alex@example.com',
			status: 'active',
			inviteToken: 'judge-alex-link',
			invitedAt: '2026-12-03T09:00:00.000Z',
			activatedAt: '2026-12-03T10:10:00.000Z'
		},
		{
			id: 'judge-priya',
			name: 'Priya Shah',
			email: 'priya@example.com',
			status: 'active',
			inviteToken: 'judge-priya-link',
			invitedAt: '2026-12-03T09:00:00.000Z',
			activatedAt: '2026-12-03T11:20:00.000Z'
		},
		{
			id: 'judge-daniel',
			name: 'Daniel Kim',
			email: 'daniel@example.com',
			status: 'active',
			inviteToken: 'judge-daniel-link',
			invitedAt: '2026-12-03T09:00:00.000Z',
			activatedAt: '2026-12-03T12:05:00.000Z'
		},
		{
			id: 'judge-sofia',
			name: 'Sofia Martinez',
			email: 'sofia@example.com',
			status: 'active',
			inviteToken: 'judge-sofia-link',
			invitedAt: '2026-12-03T09:00:00.000Z',
			activatedAt: '2026-12-03T13:40:00.000Z'
		}
	],
	judgeSession: null,
	reviews: [
		review(
			'review-alex-null',
			'judge-alex',
			{
				creativity: 24,
				functionality: 27,
				engineering: 21,
				uiUx: 12,
				frontendDeployment: 10,
				backendDeployment: 8
			},
			-2,
			{
				strengths: 'Clear problem framing and a polished core workflow.',
				improvements: 'A stronger onboarding flow would make the first-run experience easier.',
				overall: 'A thoughtful full-stack MVP with strong technical decisions.'
			}
		),
		review(
			'review-priya-null',
			'judge-priya',
			{
				creativity: 26,
				functionality: 25,
				engineering: 20,
				uiUx: 13,
				frontendDeployment: 10,
				backendDeployment: 9
			},
			-3,
			{
				strengths: 'The product idea is distinctive and the interface feels intentional.',
				improvements: 'Document the setup and deployment process more clearly.',
				overall: 'Strong concept with a few rough edges.'
			}
		),
		review(
			'review-daniel-null',
			'judge-daniel',
			{
				creativity: 22,
				functionality: 28,
				engineering: 22,
				uiUx: 11,
				frontendDeployment: 8,
				backendDeployment: 7
			},
			-1,
			{
				strengths: 'The application works reliably and the main flows are complete.',
				improvements: 'Add automated tests around the event queue.',
				overall: 'A dependable submission with a clear engineering story.'
			}
		),
		review(
			'review-sofia-null',
			'judge-sofia',
			{
				creativity: 25,
				functionality: 26,
				engineering: 23,
				uiUx: 14,
				frontendDeployment: 10,
				backendDeployment: 9
			},
			-4,
			{
				strengths: 'Excellent visual hierarchy and a compelling demonstration.',
				improvements: 'Tighten the error states and explain the architecture in the README.',
				overall: 'One of the more complete and considered submissions.'
			}
		)
	],
	emailTemplates: [
		{
			id: 'template-registration',
			name: 'Registration confirmation',
			category: 'registration',
			subject: 'You’re registered for Build Week',
			body: 'Hi {{participant.name}},\n\nYour Build Week registration is confirmed.\n\nKeep an eye on {{event.name}} updates and read the competition rules:\n{{event.rules_url}}\n\nSee you at kickoff.',
			updatedAt: '2026-12-03T09:00:00.000Z'
		},
		{
			id: 'template-team-assignment',
			name: 'Team assignment',
			category: 'team',
			subject: 'Your Build Week team',
			body: 'Hi {{participant.name}},\n\nYou’ve been placed in {{team.name}}.\n\nIntroduce yourself to your teammates and start planning your build.\n\nRules: {{event.rules_url}}',
			updatedAt: '2026-12-03T09:00:00.000Z'
		},
		{
			id: 'template-submission-access',
			name: 'Submission access link',
			category: 'submission',
			subject: 'Your Build Week submission link',
			body: 'Hi {{participant.name}},\n\nRequest a private, single-use link to work on {{team.name}}’s submission:\n{{submission.link}}\n\nThe link expires 15 minutes after it is requested.',
			updatedAt: '2026-12-03T09:00:00.000Z'
		},
		{
			id: 'template-submission-receipt',
			name: 'Submission receipt',
			category: 'submission',
			subject: 'Build Week submission received',
			body: 'Hi {{participant.name}},\n\nWe received {{team.name}}’s project submission.\n\nYour submission is now locked. The announced commit snapshot will be used for judging.\n\nView your submission: {{submission.url}}',
			updatedAt: '2026-12-03T09:00:00.000Z'
		},
		{
			id: 'template-kickoff-rules',
			name: 'Kickoff and rules',
			category: 'event',
			subject: 'Build Week starts now — read the rules',
			body: 'Hi {{participant.name}},\n\nBuild Week starts now. Your team is {{team.name}}.\n\nRead the full competition rules before you begin:\n{{event.rules_url}}\n\nBuild something meaningful. Take ownership of it. Ship it.',
			updatedAt: '2026-12-03T09:00:00.000Z'
		},
		{
			id: 'template-feedback-released',
			name: 'Results and feedback released',
			category: 'results',
			subject: 'Your Build Week results are ready',
			body: 'Hi {{participant.name}},\n\nResults and written judge feedback for {{submission.project_name}} by {{team.name}} are now available.\n\nView your feedback: {{results.url}}\n\nThank you for taking part in Build Week.',
			updatedAt: '2026-12-03T09:00:00.000Z'
		}
	],
	emailSends: [],
	resultRelease: null,
	resultAccessLinks: [],
	certificates: [],
	auditEvents: [
		{
			id: 'audit-seed-1',
			eventId: 'event-build-week',
			actor: 'Maya Okonkwo',
			action: 'team.created',
			summary: 'Byte Me registered as a self-organised team.',
			teamId: 'team-byte-me',
			createdAt: '2026-12-02T10:00:00.000Z'
		},
		{
			id: 'audit-seed-2',
			eventId: 'event-build-week',
			actor: 'Maya Okonkwo',
			action: 'consent.granted',
			summary: 'Byte Me granted the organiser permission to add a member.',
			teamId: 'team-byte-me',
			createdAt: '2026-12-02T10:05:00.000Z'
		},
		{
			id: 'audit-seed-3',
			eventId: 'event-build-week',
			actor: 'Tomás Rivera',
			action: 'team.created',
			summary: 'Null Pointer registered as a self-organised team.',
			teamId: 'team-null-pointer',
			createdAt: '2026-12-03T14:30:00.000Z'
		}
	]
};

/** A completed past event so the prototype can demonstrate history and the winners archive. */
export const seedHistoryWorkspace: EventWorkspace = {
	id: 'event-winter-2026',
	completedAt: '2026-10-21T10:00:00.000Z',
	event: {
		name: 'Build Week — Winter Build 2026',
		lifecycle: 'progress',
		registrationState: 'closed',
		buildStart: '2026-10-12T17:00',
		buildEnd: '2026-10-19T17:00',
		timezone: 'UTC',
		submissionsOpen: false,
		rulesVersion: '1.0',
		completedAt: '2026-10-21T10:00:00.000Z'
	},
	teams: [
		{
			id: 'hist-team-lumen',
			name: 'Lumen',
			code: 'WB-LUMEN',
			origin: 'self-organised',
			captainId: 'hist-reg-maya',
			maxMembers: 4,
			consentStatus: 'granted',
			createdAt: '2026-10-01T10:00:00.000Z'
		},
		{
			id: 'hist-team-fern',
			name: 'Fern',
			code: 'WB-FERN',
			origin: 'self-organised',
			captainId: 'hist-reg-lena',
			maxMembers: 4,
			consentStatus: 'granted',
			createdAt: '2026-10-01T10:30:00.000Z'
		},
		{
			id: 'hist-team-atlas',
			name: 'Atlas',
			code: 'WB-ATLAS',
			origin: 'self-organised',
			captainId: 'hist-reg-idris',
			maxMembers: 4,
			consentStatus: 'granted',
			createdAt: '2026-10-01T11:00:00.000Z'
		}
	],
	registrants: [
		{
			id: 'hist-reg-maya',
			name: 'Maya Okonkwo',
			email: 'maya@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-lumen',
			source: 'team-captain',
			registeredAt: '2026-10-01T10:00:00.000Z'
		},
		{
			id: 'hist-reg-sam',
			name: 'Sam Okafor',
			email: 'sam@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-lumen',
			source: 'individual',
			registeredAt: '2026-10-01T10:05:00.000Z'
		},
		{
			id: 'hist-reg-lena',
			name: 'Lena Fischer',
			email: 'lena@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-fern',
			source: 'team-captain',
			registeredAt: '2026-10-01T10:30:00.000Z'
		},
		{
			id: 'hist-reg-nadia',
			name: 'Nadia Petrov',
			email: 'nadia@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-fern',
			source: 'individual',
			registeredAt: '2026-10-01T10:35:00.000Z'
		},
		{
			id: 'hist-reg-idris',
			name: 'Idris Bello',
			email: 'idris@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-atlas',
			source: 'team-captain',
			registeredAt: '2026-10-01T11:00:00.000Z'
		},
		{
			id: 'hist-reg-priya',
			name: 'Priya Nair',
			email: 'priya.nair@example.com',
			entryType: 'team-member',
			teamId: 'hist-team-atlas',
			source: 'individual',
			registeredAt: '2026-10-01T11:05:00.000Z'
		}
	],
	submissions: [
		{
			id: 'hist-submission-lumen',
			teamId: 'hist-team-lumen',
			submittedBy: 'Maya Okonkwo',
			projectName: 'Pocket Garden',
			projectType: 'full-stack',
			appUrl: 'https://pocket-garden.example.com',
			backendUrl: 'https://api.pocket-garden.example.com',
			repositories: ['https://github.com/example/pocket-garden'],
			about:
				'A calm plant-care companion that helps busy people keep a small garden alive with gentle, timely nudges.',
			challenge:
				'We had to schedule reminders reliably across time zones, so we stored local care windows and resolved them on the server.',
			videoUrl: 'https://youtube.com/watch?v=pocket-garden-demo',
			submittedAt: '2026-10-19T14:00:00.000Z',
			commitCapture: 'demo',
			commitSnapshot: [
				{
					repositoryUrl: 'https://github.com/example/pocket-garden',
					defaultBranch: 'main',
					commitSha: '9b2c4d6e8f0a1b3c5d7e9f1a2b4c6d8e0f1a3b5c',
					committedAt: '2026-10-19T13:40:00.000Z'
				}
			]
		},
		{
			id: 'hist-submission-fern',
			teamId: 'hist-team-fern',
			submittedBy: 'Lena Fischer',
			projectName: 'Route Notes',
			projectType: 'full-stack',
			appUrl: 'https://route-notes.example.com',
			backendUrl: 'https://api.route-notes.example.com',
			repositories: ['https://github.com/example/route-notes'],
			about:
				'A shared field journal for walking groups, combining route notes, photos, and small discoveries.',
			challenge:
				'Offline drafts had to merge cleanly when several walkers returned to signal at once.',
			videoUrl: 'https://youtube.com/watch?v=route-notes-demo',
			submittedAt: '2026-10-19T14:15:00.000Z',
			commitCapture: 'demo',
			commitSnapshot: [
				{
					repositoryUrl: 'https://github.com/example/route-notes',
					defaultBranch: 'main',
					commitSha: '1a3c5e7f9b2d4f6a8c0e2f4b6d8a0c2e4f6b8d0a',
					committedAt: '2026-10-19T14:02:00.000Z'
				}
			]
		},
		{
			id: 'hist-submission-atlas',
			teamId: 'hist-team-atlas',
			submittedBy: 'Idris Bello',
			projectName: 'Civic Signal',
			projectType: 'frontend-only',
			appUrl: 'https://civic-signal.example.com',
			backendUrl: null,
			repositories: ['https://github.com/example/civic-signal'],
			about:
				'A lightweight board that turns scattered community notices into a clear weekly signal.',
			challenge:
				'We kept the interface useful on slow connections by shipping a tiny static bundle and caching the board locally.',
			videoUrl: 'https://youtube.com/watch?v=civic-signal-demo',
			submittedAt: '2026-10-19T14:30:00.000Z',
			commitCapture: 'demo',
			commitSnapshot: [
				{
					repositoryUrl: 'https://github.com/example/civic-signal',
					defaultBranch: 'main',
					commitSha: '3c5e7a9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c',
					committedAt: '2026-10-19T14:20:00.000Z'
				}
			]
		}
	],
	drafts: [],
	participantAccessLinks: [],
	judges: [
		{
			id: 'hist-judge-jordan',
			name: 'Jordan Lee',
			email: 'jordan@example.com',
			status: 'active',
			inviteToken: 'hist-judge-jordan-link',
			invitedAt: '2026-10-02T09:00:00.000Z',
			activatedAt: '2026-10-02T09:20:00.000Z'
		},
		{
			id: 'hist-judge-casey',
			name: 'Casey Wong',
			email: 'casey@example.com',
			status: 'active',
			inviteToken: 'hist-judge-casey-link',
			invitedAt: '2026-10-02T09:00:00.000Z',
			activatedAt: '2026-10-02T09:30:00.000Z'
		}
	],
	reviews: [
		{
			id: 'hist-review-jordan-lumen',
			judgeId: 'hist-judge-jordan',
			submissionId: 'hist-submission-lumen',
			status: 'submitted',
			scores: {
				creativity: 27,
				functionality: 26,
				engineering: 22,
				uiUx: 13,
				frontendDeployment: 10,
				backendDeployment: 9
			},
			slopPenalty: 0,
			feedback: {
				strengths: 'Warm, specific product thinking with a genuinely useful core loop.',
				improvements: 'The first-run setup could explain care windows more clearly.',
				overall: 'A polished full-stack product with a strong point of view.'
			},
			updatedAt: '2026-10-20T09:00:00.000Z',
			submittedAt: '2026-10-20T09:00:00.000Z'
		},
		{
			id: 'hist-review-casey-lumen',
			judgeId: 'hist-judge-casey',
			submissionId: 'hist-submission-lumen',
			status: 'submitted',
			scores: {
				creativity: 26,
				functionality: 27,
				engineering: 23,
				uiUx: 12,
				frontendDeployment: 10,
				backendDeployment: 9
			},
			slopPenalty: -1,
			feedback: {
				strengths: 'Careful engineering and a coherent visual language.',
				improvements: 'Two or three more empty states would make the product feel finished.',
				overall: 'Excellent execution and a memorable idea.'
			},
			updatedAt: '2026-10-20T09:10:00.000Z',
			submittedAt: '2026-10-20T09:10:00.000Z'
		},
		{
			id: 'hist-review-jordan-fern',
			judgeId: 'hist-judge-jordan',
			submissionId: 'hist-submission-fern',
			status: 'submitted',
			scores: {
				creativity: 23,
				functionality: 24,
				engineering: 20,
				uiUx: 12,
				frontendDeployment: 9,
				backendDeployment: 7
			},
			slopPenalty: 0,
			feedback: {
				strengths: 'A thoughtful collaboration model with real-world detail.',
				improvements: 'The merge flow needs clearer feedback when conflicts resolve.',
				overall: 'A useful product with a strong sense of place.'
			},
			updatedAt: '2026-10-20T09:20:00.000Z',
			submittedAt: '2026-10-20T09:20:00.000Z'
		},
		{
			id: 'hist-review-casey-fern',
			judgeId: 'hist-judge-casey',
			submissionId: 'hist-submission-fern',
			status: 'submitted',
			scores: {
				creativity: 22,
				functionality: 24,
				engineering: 19,
				uiUx: 12,
				frontendDeployment: 9,
				backendDeployment: 7
			},
			slopPenalty: 0,
			feedback: {
				strengths: 'Genuinely collaborative and easy to understand.',
				improvements: 'Tighten the draft conflict experience and add a short demo path.',
				overall: 'A solid, likeable submission.'
			},
			updatedAt: '2026-10-20T09:30:00.000Z',
			submittedAt: '2026-10-20T09:30:00.000Z'
		},
		{
			id: 'hist-review-jordan-atlas',
			judgeId: 'hist-judge-jordan',
			submissionId: 'hist-submission-atlas',
			status: 'submitted',
			scores: {
				creativity: 21,
				functionality: 21,
				engineering: 17,
				uiUx: 11,
				frontendDeployment: 8,
				backendDeployment: 0
			},
			slopPenalty: 0,
			feedback: {
				strengths: 'Clear civic purpose and a very fast experience.',
				improvements: 'Give organisers a way to verify posts before they go live.',
				overall: 'A focused frontend-only MVP that does one thing well.'
			},
			updatedAt: '2026-10-20T09:40:00.000Z',
			submittedAt: '2026-10-20T09:40:00.000Z'
		},
		{
			id: 'hist-review-casey-atlas',
			judgeId: 'hist-judge-casey',
			submissionId: 'hist-submission-atlas',
			status: 'submitted',
			scores: {
				creativity: 20,
				functionality: 22,
				engineering: 16,
				uiUx: 11,
				frontendDeployment: 8,
				backendDeployment: 0
			},
			slopPenalty: 0,
			feedback: {
				strengths: 'Simple, legible, and respectful of the reader’s time.',
				improvements: 'A little more structure would help busy organisers.',
				overall: 'A clear and useful frontend build.'
			},
			updatedAt: '2026-10-20T09:50:00.000Z',
			submittedAt: '2026-10-20T09:50:00.000Z'
		}
	],
	emailSends: [],
	resultRelease: {
		id: 'hist-release-winter-2026',
		releasedAt: '2026-10-21T10:00:00.000Z',
		entries: [
			{
				submissionId: 'hist-submission-lumen',
				teamId: 'hist-team-lumen',
				teamName: 'Lumen',
				projectName: 'Pocket Garden',
				projectType: 'full-stack',
				averageScore: 106.5,
				normalizedScore: 88.75,
				reviewCount: 2,
				rank: 1,
				feedback: [
					{
						strengths: 'Warm, specific product thinking with a genuinely useful core loop.',
						improvements: 'The first-run setup could explain care windows more clearly.',
						overall: 'A polished full-stack product with a strong point of view.'
					}
				],
				awards: [
					{
						kind: 'first-place',
						label: 'First place',
						source: 'ranking',
						teamId: 'hist-team-lumen',
						teamName: 'Lumen',
						submissionId: 'hist-submission-lumen',
						joint: false,
						publicConsent: true
					}
				],
				summary: {
					strengths: [
						{
							text: 'Warm, specific product thinking with a genuinely useful core loop.',
							mentions: 1
						}
					],
					improvements: [
						{ text: 'The first-run setup could explain care windows more clearly.', mentions: 1 }
					],
					overall: [
						{ text: 'A polished full-stack product with a strong point of view.', mentions: 1 }
					]
				}
			},
			{
				submissionId: 'hist-submission-fern',
				teamId: 'hist-team-fern',
				teamName: 'Fern',
				projectName: 'Route Notes',
				projectType: 'full-stack',
				averageScore: 94,
				normalizedScore: 85.45,
				reviewCount: 2,
				rank: 2,
				feedback: [
					{
						strengths: 'A thoughtful collaboration model with real-world detail.',
						improvements: 'The merge flow needs clearer feedback when conflicts resolve.',
						overall: 'A useful product with a strong sense of place.'
					}
				],
				awards: [],
				summary: {
					strengths: [
						{ text: 'A thoughtful collaboration model with real-world detail.', mentions: 1 }
					],
					improvements: [
						{ text: 'The merge flow needs clearer feedback when conflicts resolve.', mentions: 1 }
					],
					overall: [{ text: 'A useful product with a strong sense of place.', mentions: 1 }]
				}
			},
			{
				submissionId: 'hist-submission-atlas',
				teamId: 'hist-team-atlas',
				teamName: 'Atlas',
				projectName: 'Civic Signal',
				projectType: 'frontend-only',
				averageScore: 77.5,
				normalizedScore: 70.45,
				reviewCount: 2,
				rank: 3,
				feedback: [
					{
						strengths: 'Clear civic purpose and a very fast experience.',
						improvements: 'Give organisers a way to verify posts before they go live.',
						overall: 'A focused frontend-only MVP that does one thing well.'
					}
				],
				awards: [
					{
						kind: 'audience-choice',
						label: 'Audience choice',
						source: 'manual',
						teamId: 'hist-team-atlas',
						teamName: 'Atlas',
						submissionId: 'hist-submission-atlas',
						joint: false,
						publicConsent: true
					}
				],
				summary: {
					strengths: [{ text: 'Clear civic purpose and a very fast experience.', mentions: 1 }],
					improvements: [
						{ text: 'Give organisers a way to verify posts before they go live.', mentions: 1 }
					],
					overall: [{ text: 'A focused frontend-only MVP that does one thing well.', mentions: 1 }]
				}
			}
		],
		awards: [
			{
				kind: 'first-place',
				label: 'First place',
				source: 'ranking',
				teamId: 'hist-team-lumen',
				teamName: 'Lumen',
				submissionId: 'hist-submission-lumen',
				joint: false,
				publicConsent: true
			},
			{
				kind: 'audience-choice',
				label: 'Audience choice',
				source: 'manual',
				teamId: 'hist-team-atlas',
				teamName: 'Atlas',
				submissionId: 'hist-submission-atlas',
				joint: false,
				publicConsent: true
			}
		],
		participants: [
			{
				registrantId: 'hist-reg-maya',
				name: 'Maya Okonkwo',
				teamId: 'hist-team-lumen',
				teamName: 'Lumen',
				award: 'first-place'
			},
			{
				registrantId: 'hist-reg-sam',
				name: 'Sam Okafor',
				teamId: 'hist-team-lumen',
				teamName: 'Lumen',
				award: 'first-place'
			},
			{
				registrantId: 'hist-reg-lena',
				name: 'Lena Fischer',
				teamId: 'hist-team-fern',
				teamName: 'Fern',
				award: 'participation'
			},
			{
				registrantId: 'hist-reg-nadia',
				name: 'Nadia Petrov',
				teamId: 'hist-team-fern',
				teamName: 'Fern',
				award: 'participation'
			},
			{
				registrantId: 'hist-reg-idris',
				name: 'Idris Bello',
				teamId: 'hist-team-atlas',
				teamName: 'Atlas',
				award: 'audience-choice'
			},
			{
				registrantId: 'hist-reg-priya',
				name: 'Priya Nair',
				teamId: 'hist-team-atlas',
				teamName: 'Atlas',
				award: 'audience-choice'
			}
		],
		publicWinners: true
	},
	resultAccessLinks: [
		{
			id: 'hist-link-lumen',
			token: 'res_winterlumen2026',
			teamId: 'hist-team-lumen',
			releaseId: 'hist-release-winter-2026',
			createdAt: '2026-10-21T10:00:00.000Z',
			expiresAt: '2027-01-19T10:00:00.000Z',
			revokedAt: null
		},
		{
			id: 'hist-link-fern',
			token: 'res_winterfern2026',
			teamId: 'hist-team-fern',
			releaseId: 'hist-release-winter-2026',
			createdAt: '2026-10-21T10:00:00.000Z',
			expiresAt: '2027-01-19T10:00:00.000Z',
			revokedAt: null
		},
		{
			id: 'hist-link-atlas',
			token: 'res_winteratlas2026',
			teamId: 'hist-team-atlas',
			releaseId: 'hist-release-winter-2026',
			createdAt: '2026-10-21T10:00:00.000Z',
			expiresAt: '2027-01-19T10:00:00.000Z',
			revokedAt: null
		}
	],
	certificates: [],
	auditEvents: [
		{
			id: 'hist-audit-1',
			eventId: 'event-winter-2026',
			actor: 'organiser@example.com',
			action: 'results.released',
			summary: 'Winter Build 2026 results approved and archived.',
			teamId: null,
			createdAt: '2026-10-21T10:00:00.000Z'
		}
	]
};

export const DEMO_ADMIN_EMAIL = 'organiser@example.com';
export const DEMO_TEAM_ID = 'team-byte-me';
export const DEMO_TEAM_MEMBER = 'Maya Okonkwo';
export const DEMO_JUDGE_ID = 'judge-demo';
export const DEMO_JUDGE_EMAIL = 'judge@example.com';
