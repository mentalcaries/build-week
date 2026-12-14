export const MERGE_VARIABLES = [
	'participant.name',
	'participant.first_name',
	'team.name',
	'submission.project_name',
	'event.name',
	'event.rules_url',
	'submission.link',
	'submission.url',
	'results.url'
] as const;

export type MergeVariable = (typeof MERGE_VARIABLES)[number];

export function renderTemplate(
	template: string,
	values: Partial<Record<MergeVariable, string>>
): string {
	return template.replace(/\{\{([a-z._]+)\}\}/g, (_match, key: string) => {
		const value = values[key as MergeVariable];
		return value ?? '';
	});
}

export function findUnknownVariables(template: string): string[] {
	const allowed = new Set<string>(MERGE_VARIABLES);
	return [...template.matchAll(/\{\{([a-z._]+)\}\}/g)]
		.map((match) => match[1])
		.filter((key) => !allowed.has(key));
}
