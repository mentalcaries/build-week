import { describe, expect, it } from 'vitest';
import { EVENT_TIME_ZONE } from '#lib/utils/format.js';
import { eventConfig, selectPublicEvent } from './events.js';

const event = {
	name: 'April Build Week',
	buildStart: '2099-04-10T17:00',
	buildEnd: '2099-04-17T17:00',
	timezone: EVENT_TIME_ZONE,
	publishedAt: '2099-04-01T15:00:00.000Z',
	registrationOpensAt: new Date('2099-04-03T21:00:00.000Z'),
	registrationState: 'not_open' as const,
	rulesVersion: '1'
};

const opening = event.registrationOpensAt.getTime();
const kickoff = Date.parse('2099-04-10T21:00:00.000Z');

describe('scheduled registration', () => {
	it('opens at the scheduled New York time and closes exactly at kickoff', () => {
		expect(eventConfig(event, opening - 1).registrationState).toBe('not_open');
		expect(eventConfig(event, opening).registrationState).toBe('open');
		expect(eventConfig(event, kickoff - 1).registrationState).toBe('open');
		expect(eventConfig(event, kickoff)).toMatchObject({
			registrationState: 'closed',
			lifecycle: 'progress'
		});
	});

	it('keeps private events closed even after the scheduled time', () => {
		expect(eventConfig({ ...event, publishedAt: null }, opening).registrationState).toBe(
			'not_open'
		);
	});

	it('honors manual overrides without dropping the kickoff deadline', () => {
		const manual = { ...event, registrationState: 'open' } as const;
		expect(eventConfig(manual, opening - 1).registrationState).toBe('open');
		expect(eventConfig(manual, kickoff).registrationState).toBe('closed');
		expect(eventConfig({ ...event, registrationState: 'closed' }, opening).registrationState).toBe(
			'closed'
		);
	});

	it('supports older events in their saved timezone without a schedule', () => {
		const previous = {
			...event,
			timezone: 'UTC',
			registrationOpensAt: null,
			registrationState: 'open'
		} as const;
		expect(eventConfig(previous, Date.parse('2099-04-10T16:59:59Z')).registrationState).toBe(
			'open'
		);
		expect(eventConfig(previous, Date.parse('2099-04-10T17:00:00Z')).registrationState).toBe(
			'closed'
		);
	});

	it('keeps the running build visible ahead of a future registration countdown', () => {
		const current = { ...event, id: 'current' };
		const next = {
			...event,
			id: 'next',
			buildStart: '2099-04-24T17:00',
			buildEnd: '2099-05-01T17:00',
			registrationOpensAt: new Date('2099-04-20T21:00:00.000Z')
		};
		const orderedAnnouncements = [next, current];
		expect(selectPublicEvent(orderedAnnouncements, kickoff - 1)?.row.id).toBe('current');
		expect(selectPublicEvent(orderedAnnouncements, kickoff)?.row.id).toBe('current');
		const nextAccepting = { ...next, registrationOpensAt: new Date(kickoff + 1) };
		expect(selectPublicEvent([nextAccepting, current], kickoff + 1)?.row.id).toBe('next');
		expect(selectPublicEvent(orderedAnnouncements, Date.parse('2099-04-17T21:00Z'))?.row.id).toBe(
			'next'
		);
		expect(selectPublicEvent([current], Date.parse('2099-04-17T21:00Z'))?.row.id).toBe('current');
	});
});
