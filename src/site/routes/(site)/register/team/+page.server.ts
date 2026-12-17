import { error } from '@sveltejs/kit';
import { getDb } from '#lib/server/db/index.js';
import { isServerConfigured } from '#lib/server/env.js';
import { loadPublicEvent } from '#lib/server/events.js';
import { isTeamChangesLocked } from '#lib/utils/roster.js';
import type { PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store' });
	if (!isServerConfigured()) error(404, 'Page not found');
	const registration = await loadPublicEvent(getDb(), true);
	if (!registration) error(404, 'Page not found');
	return { registration, teamsOpen: !isTeamChangesLocked(registration.event) };
};
