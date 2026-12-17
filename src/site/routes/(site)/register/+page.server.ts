import { getPublicEvent } from '#lib/server/public-event.js';
import type { PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store' });
	return { registration: await getPublicEvent() };
};
