import { json } from '@sveltejs/kit';
import { requireOrganiser } from '#lib/server/auth/session.js';
import { getDb } from '#lib/server/db/index.js';
import { manageEvent, SELECTED_EVENT_COOKIE } from '#lib/server/events.js';
import { managementCommand } from '#lib/server/management-input.js';
import { manageRoster } from '#lib/server/rosters.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url, cookies }) => {
	if (request.headers.get('origin') !== url.origin) {
		return json({ ok: false, message: 'This request could not be saved.' }, { status: 403 });
	}
	await requireOrganiser(locals);
	const parsed = managementCommand.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return json({ ok: false, message: 'Check the details and try again.' }, { status: 400 });
	}

	try {
		const command = parsed.data;
		if (
			command.kind === 'createEvent' ||
			command.kind === 'switchEvent' ||
			command.kind === 'updateEvent' ||
			command.kind === 'setRegistrationOpen' ||
			command.kind === 'publishEvent' ||
			command.kind === 'useRegistrationSchedule'
		) {
			const { selectedId, ...result } = await manageEvent(getDb(), command);
			if (selectedId) {
				cookies.set(SELECTED_EVENT_COOKIE, selectedId, {
					path: '/admin',
					httpOnly: true,
					sameSite: 'lax',
					secure: url.protocol === 'https:'
				});
			}
			return json(result, { status: result.errors ? 400 : 200 });
		}
		return json(await manageRoster(getDb(), command));
	} catch (cause) {
		// Drizzle errors can contain query parameters, including registrant details.
		console.error(
			'Could not update Build Week:',
			cause instanceof Error ? cause.name : 'unknown error'
		);
		return json(
			{ ok: false, message: 'Could not save the change. Please try again.' },
			{ status: 503 }
		);
	}
};
