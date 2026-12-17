import type { RequestHandler } from './$types';
import { getAuth } from '#lib/server/auth/instance.js';
import { isServerConfigured } from '#lib/server/env.js';
import { safeErrorMessage } from '#lib/server/log.js';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;
const NO_STORE = { 'cache-control': 'no-store' };

function redirectToLogin(error: string): Response {
	return new Response(null, {
		status: 303,
		headers: { location: `/admin/login?error=${error}`, ...NO_STORE }
	});
}

/**
 * Explicit, user-initiated confirmation for a magic link. The landing page
 * submits this POST form; email link scanners that only follow GET links never
 * reach the token-consuming Better Auth verify endpoint.
 */
export const POST: RequestHandler = async ({ request, url }) => {
	const origin = request.headers.get('origin');
	if (!origin || origin !== url.origin) {
		return new Response('Forbidden', {
			status: 403,
			headers: { 'content-type': 'text/plain; charset=utf-8', ...NO_STORE }
		});
	}

	const form = await request.formData();
	const rawToken = form.get('token');
	const token = typeof rawToken === 'string' ? rawToken : '';
	if (!TOKEN_PATTERN.test(token)) return redirectToLogin('link');

	if (!isServerConfigured()) {
		return new Response('Sign-in is temporarily unavailable. Please try again later.', {
			status: 503,
			headers: {
				'content-type': 'text/plain; charset=utf-8',
				...NO_STORE
			}
		});
	}

	try {
		const verifyUrl = new URL('/api/auth/magic-link/verify', url.origin);
		verifyUrl.searchParams.set('token', token);
		verifyUrl.searchParams.set('callbackURL', '/admin');
		verifyUrl.searchParams.set('errorCallbackURL', '/admin/login?error=link');

		const headers = new Headers(request.headers);
		headers.delete('content-type');
		headers.delete('content-length');

		const response = await getAuth().handler(
			new Request(verifyUrl, {
				method: 'GET',
				headers
			})
		);

		const responseHeaders = new Headers(response.headers);
		responseHeaders.set('cache-control', 'no-store');

		if (response.status >= 300 && response.status < 400) {
			return new Response(null, { status: response.status, headers: responseHeaders });
		}

		// Better Auth always redirects for a valid callbackURL; fail closed if it
		// ever returns something else.
		console.error('Unexpected magic-link verification response:', response.status);
		return redirectToLogin('link');
	} catch (cause) {
		console.error('Failed to verify organiser magic link:', safeErrorMessage(cause));
		return redirectToLogin('unavailable');
	}
};
