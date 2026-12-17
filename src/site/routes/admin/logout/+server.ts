import type { RequestHandler } from './$types';
import { getAuth } from '#lib/server/auth/instance.js';
import { isServerConfigured } from '#lib/server/env.js';
import { safeErrorMessage } from '#lib/server/log.js';

const NO_STORE = { 'cache-control': 'no-store' };

function redirectToLogin(): Response {
	return new Response(null, {
		status: 303,
		headers: { location: '/admin/login', ...NO_STORE }
	});
}

export const POST: RequestHandler = async ({ request, url }) => {
	// Same-origin only. Browsers always send Origin on POST; a missing or
	// mismatched Origin is rejected rather than guessed.
	const origin = request.headers.get('origin');
	if (!origin || origin !== url.origin) {
		return new Response('Forbidden', {
			status: 403,
			headers: { 'content-type': 'text/plain; charset=utf-8', ...NO_STORE }
		});
	}

	if (!isServerConfigured()) return redirectToLogin();

	try {
		const response = await getAuth().api.signOut({
			headers: request.headers,
			asResponse: true
		});

		const headers = new Headers({ location: '/admin/login', ...NO_STORE });
		const setCookies =
			typeof response.headers.getSetCookie === 'function'
				? response.headers.getSetCookie()
				: [response.headers.get('set-cookie')].filter((value): value is string => Boolean(value));
		for (const cookie of setCookies) headers.append('set-cookie', cookie);

		return new Response(null, { status: 303, headers });
	} catch (cause) {
		console.error('Failed to sign out organiser:', safeErrorMessage(cause));
		return redirectToLogin();
	}
};
