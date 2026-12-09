import type { BuildWeekData } from '#lib/types.js';

export const seedData: BuildWeekData = {
	event: {
		name: 'Build Week — Community build week',
		lifecycle: 'upcoming',
		registrationState: 'open',
		buildStart: '2027-01-11T17:00',
		buildEnd: '2027-01-18T17:00',
		timezone: 'UTC',
		submissionsOpen: true
	},
	teams: [
		{
			id: 'team-byte-me',
			name: 'Byte Me',
			code: 'HS-BYTE-ME',
			createdAt: '2026-12-02T10:00:00.000Z'
		},
		{
			id: 'team-null-pointer',
			name: 'Null Pointer',
			code: 'HS-NULL-POINTER',
			createdAt: '2026-12-03T14:30:00.000Z'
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
		}
	],
	submissions: [],
	drafts: [],
	messages: [
		{
			id: 'message-seed',
			recipient: 'Idris Bello',
			target: 'idris@example.com',
			body: 'You’re in Byte Me. Introduce yourself and start planning what you’ll build.',
			sentAt: '2026-12-05T11:20:00.000Z'
		}
	],
	adminSession: null,
	demoAccess: null
};

export const DEMO_ADMIN_EMAIL = 'organiser@example.com';
export const DEMO_TEAM_ID = 'team-byte-me';
export const DEMO_TEAM_MEMBER = 'Maya Okonkwo';
