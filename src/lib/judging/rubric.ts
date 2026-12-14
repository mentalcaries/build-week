import type { CriteriaScores, ProjectType, ReviewCriterionKey } from '#lib/types.js';

export interface RubricCriterion {
	key: ReviewCriterionKey;
	label: string;
	max: number;
	description: string;
}

export const RUBRIC: RubricCriterion[] = [
	{
		key: 'creativity',
		label: 'Creativity and originality',
		max: 30,
		description: 'Originality, relevance to the theme, and creativity of the implementation.'
	},
	{
		key: 'functionality',
		label: 'Functionality',
		max: 30,
		description: 'Whether the core features work and deliver on the project’s stated purpose.'
	},
	{
		key: 'engineering',
		label: 'Engineering practices',
		max: 25,
		description: 'Collaboration, Git history, code quality, documentation, and technical decisions.'
	},
	{
		key: 'uiUx',
		label: 'UI/UX',
		max: 15,
		description: 'Clarity, consistency, usability, and how well the interface supports the product.'
	},
	{
		key: 'frontendDeployment',
		label: 'Frontend deployment',
		max: 10,
		description: 'Whether the frontend is successfully deployed and publicly accessible.'
	},
	{
		key: 'backendDeployment',
		label: 'Backend deployment',
		max: 10,
		description: 'Whether a backend exists, is deployed, and is accessible to the application.'
	}
];

export const CRITERIA_MAX = RUBRIC.reduce((sum, criterion) => sum + criterion.max, 0);
export const PROJECT_CAPS: Record<ProjectType, number> = {
	'frontend-only': 110,
	'full-stack': 120
};
export const SLOP_MAX = 10;

export function emptyScores(): CriteriaScores {
	return {
		creativity: 0,
		functionality: 0,
		engineering: 0,
		uiUx: 0,
		frontendDeployment: 0,
		backendDeployment: 0
	};
}

export function scoreBreakdown(
	scores: CriteriaScores,
	slopPenalty: number,
	projectType: ProjectType
) {
	const subtotal = RUBRIC.reduce((sum, criterion) => sum + (scores[criterion.key] ?? 0), 0);
	const adjusted = subtotal + slopPenalty;
	const cap = PROJECT_CAPS[projectType];
	return {
		subtotal,
		adjusted,
		cap,
		final: Math.min(cap, Math.max(0, adjusted))
	};
}

export function validateScores(
	scores: CriteriaScores,
	slopPenalty: number,
	projectType: ProjectType
): Record<string, string> {
	const errors: Record<string, string> = {};

	for (const criterion of RUBRIC) {
		const value = scores[criterion.key];
		if (criterion.key === 'backendDeployment' && projectType === 'frontend-only') continue;
		if (!Number.isInteger(value) || value < 0 || value > criterion.max) {
			errors[criterion.key] = `Enter a whole number from 0 to ${criterion.max}.`;
		}
	}

	if (!Number.isInteger(slopPenalty) || slopPenalty < -SLOP_MAX || slopPenalty > 0) {
		errors.slopPenalty = 'Enter a deduction from 0 to 10.';
	}

	return errors;
}
