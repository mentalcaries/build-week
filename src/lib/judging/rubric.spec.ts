import { describe, expect, it } from 'vitest';
import {
	CRITERIA_MAX,
	PROJECT_CAPS,
	RUBRIC,
	emptyScores,
	scoreBreakdown,
	validateScores
} from './rubric';

describe('judging rubric', () => {
	it('matches the published 120-point criteria', () => {
		expect(CRITERIA_MAX).toBe(120);
		expect(RUBRIC.map((criterion) => criterion.max)).toEqual([30, 30, 25, 15, 10, 10]);
	});

	it('calculates full-stack totals with a negative slop penalty', () => {
		const scores = {
			creativity: 25,
			functionality: 28,
			engineering: 22,
			uiUx: 13,
			frontendDeployment: 10,
			backendDeployment: 9
		};
		expect(scoreBreakdown(scores, -3, 'full-stack')).toMatchObject({
			subtotal: 107,
			adjusted: 104,
			cap: 120,
			final: 104
		});
	});

	it('caps frontend-only projects at 110', () => {
		const scores = emptyScores();
		Object.assign(scores, {
			creativity: 30,
			functionality: 30,
			engineering: 25,
			uiUx: 15,
			frontendDeployment: 10,
			backendDeployment: 0
		});
		expect(scoreBreakdown(scores, 0, 'frontend-only').final).toBe(PROJECT_CAPS['frontend-only']);
	});

	it('never produces a negative final score', () => {
		expect(scoreBreakdown(emptyScores(), -10, 'full-stack').final).toBe(0);
	});

	it('validates whole-number ranges and slop direction', () => {
		expect(validateScores(emptyScores(), 0, 'frontend-only')).toEqual({});
		const errors = validateScores(
			{ ...emptyScores(), creativity: 31, functionality: -1 },
			5,
			'frontend-only'
		);
		expect(errors.creativity).toBeTruthy();
		expect(errors.functionality).toBeTruthy();
		expect(errors.slopPenalty).toBeTruthy();
	});
});
