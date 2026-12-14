import { currentRules } from '#lib/content/rules.js';

export const ssr = true;
export const prerender = true;

export function load() {
	return { rules: currentRules };
}
