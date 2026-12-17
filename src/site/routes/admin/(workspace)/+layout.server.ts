import type { LayoutServerLoad } from './$types';
import { requireOrganiser } from '#lib/server/auth/session.js';
import { getDb } from '#lib/server/db/index.js';
import { loadWorkspace, SELECTED_EVENT_COOKIE } from '#lib/server/events.js';

export const load: LayoutServerLoad = async ({ locals, cookies, url }) => {
	const organiser = await requireOrganiser(locals);
	const workspace = await loadWorkspace(
		getDb(),
		cookies.get(SELECTED_EVENT_COOKIE),
		url.pathname === '/admin/participants'
	);
	return { organiser, workspace };
};
