import { error } from '@sveltejs/kit';
import { getRulesVersion } from '#lib/content/rules.js';

export const ssr = true;
export const prerender = true;

export function entries() {
	return [{ version: '1.0' }];
}

export function load({ params }: { params: { version: string } }) {
	const rules = getRulesVersion(params.version);
	if (!rules) error(404, 'Rules version not found');
	return { rules };
}
