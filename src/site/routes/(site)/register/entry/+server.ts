import { json } from '@sveltejs/kit';
import { consumeRateLimit, createRateLimitKey } from '#lib/server/auth/rate-limit.js';
import { getDb } from '#lib/server/db/index.js';
import { getServerEnv, isServerConfigured } from '#lib/server/env.js';
import { registrationCommand } from '#lib/server/management-input.js';
import { register } from '#lib/server/rosters.js';
import type { RequestHandler } from './$types';

export const prerender = false;

export const POST: RequestHandler = async ({ request, url, getClientAddress }) => {
	const headers = { 'cache-control': 'no-store' };
	if (request.headers.get('origin') !== url.origin) {
		return json(
			{ ok: false, message: 'This request could not be saved.' },
			{ status: 403, headers }
		);
	}
	if (!isServerConfigured()) {
		return json({ ok: false, message: 'Registration is closed.' }, { status: 409, headers });
	}
	const parsed = registrationCommand.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return json(
			{ ok: false, message: 'Check the registration details and try again.' },
			{ status: 400, headers }
		);
	}
	try {
		let address = 'unknown';
		try {
			address = getClientAddress() || address;
		} catch {
			// Requests without an address use the same fallback bucket.
		}
		const db = getDb();
		const key = await createRateLimitKey(
			getServerEnv().BETTER_AUTH_SECRET,
			'registration-ip',
			address
		);
		const limit = await consumeRateLimit(db, key, { limit: 30, windowSeconds: 15 * 60 });
		if (!limit.allowed) {
			return json(
				{ ok: false, message: 'Too many registration attempts. Please try again later.' },
				{
					status: 429,
					headers: { ...headers, 'retry-after': String(limit.retryAfterSeconds) }
				}
			);
		}
		return json(await register(db, parsed.data), { headers });
	} catch (cause) {
		// Drizzle errors can contain query parameters, including registrant details.
		console.error(
			'Could not register for Build Week:',
			cause instanceof Error ? cause.name : 'unknown error'
		);
		return json(
			{ ok: false, message: 'Registration is temporarily unavailable. Please try again.' },
			{ status: 503, headers }
		);
	}
};
