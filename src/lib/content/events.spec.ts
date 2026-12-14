import { describe, expect, it } from 'vitest';
import { eventCopy, resolvePublicState } from './events';
import type { EventConfig, PublicEventState } from '#lib/types.js';

const base: EventConfig = {
	name: 'Build Week',
	lifecycle: 'upcoming',
	registrationState: 'open',
	buildStart: '2027-01-11T17:00',
	buildEnd: '2027-01-18T17:00',
	timezone: 'UTC',
	submissionsOpen: true,
	rulesVersion: '1.0',
	completedAt: null
};

describe('eventCopy', () => {
	it.each<PublicEventState>(['open', 'upcoming', 'progress', 'tba', 'complete'])(
		'returns complete copy for %s',
		(state) => {
			const copy = eventCopy(base, state);
			expect(copy.headline.length).toBeGreaterThan(0);
			expect(copy.introduction.length).toBeGreaterThan(0);
			expect(copy.panel.heading.length).toBeGreaterThan(0);
			expect(copy.dates).toMatch(/^(build\.|registration)/);
		}
	);

	it('shows a registration CTA only when registration is open', () => {
		expect(eventCopy(base, 'open').panel.action).toBe('register');
		expect(eventCopy(base, 'progress').panel.action).toBe('access');
		expect(eventCopy(base, 'upcoming').panel.action).toBe('none');
		expect(eventCopy(base, 'tba').panel.action).toBe('none');
		expect(eventCopy(base, 'complete').panel.action).toBe('none');
	});

	it('does not promise a countdown when no date is configured', () => {
		const copy = eventCopy({ ...base, buildStart: '' }, 'upcoming');
		expect(copy.panel.heading).toBe('No event scheduled yet');
		expect(copy.dates).toContain('to be announced');
	});
});

describe('resolvePublicState', () => {
	it('treats a completed event as complete regardless of other flags', () => {
		expect(
			resolvePublicState({
				...base,
				registrationState: 'open',
				lifecycle: 'progress',
				completedAt: '2026-10-21T10:00:00.000Z'
			})
		).toBe('complete');
	});

	it('lets an open registration gate take precedence', () => {
		expect(resolvePublicState({ ...base, registrationState: 'open' })).toBe('open');
	});

	it('keeps a build in progress when registration is closed', () => {
		expect(
			resolvePublicState({ ...base, lifecycle: 'progress', registrationState: 'closed' })
		).toBe('progress');
	});

	it('allows registration to reopen without losing the build lifecycle', () => {
		expect(resolvePublicState({ ...base, lifecycle: 'progress', registrationState: 'open' })).toBe(
			'open'
		);
		expect(
			resolvePublicState({ ...base, lifecycle: 'progress', registrationState: 'closed' })
		).toBe('progress');
	});

	it('keeps a non-running event on the upcoming screen when registration closes', () => {
		expect(resolvePublicState({ ...base, registrationState: 'not_open' })).toBe('upcoming');
		expect(resolvePublicState({ ...base, registrationState: 'closed' })).toBe('upcoming');
	});

	it('shows to-be-announced regardless of a stale registration gate', () => {
		expect(resolvePublicState({ ...base, lifecycle: 'tba', registrationState: 'open' })).toBe(
			'tba'
		);
	});
});
