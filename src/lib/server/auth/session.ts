import { redirect } from '@sveltejs/kit';
import { getDb } from '../db/index.js';
import { safeErrorMessage } from '../log.js';
import { findOrganiserByUserId, type Organiser } from './organisers.js';

/**
 * Re-check organiser access against the database on every guarded request, so
 * removing an organiser takes effect immediately even with an existing session.
 */
export async function getOrganiser(locals: App.Locals): Promise<Organiser | null> {
	if (!locals.session) return null;
	return findOrganiserByUserId(getDb(), locals.session.userId);
}

export async function requireOrganiser(locals: App.Locals): Promise<Organiser> {
	if (!locals.session) redirect(303, '/admin/login');

	let organiser: Organiser | null;
	try {
		organiser = await getOrganiser(locals);
	} catch (cause) {
		// Fail closed: a database error is treated as no organiser access.
		console.error('Failed to verify organiser access:', safeErrorMessage(cause));
		redirect(303, '/admin/login');
	}

	if (!organiser) redirect(303, '/admin/login?error=access');
	return organiser;
}
