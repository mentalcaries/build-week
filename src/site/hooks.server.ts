import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
import { getAuth } from '#lib/server/auth/instance.js';
import { isServerConfigured } from '#lib/server/env.js';
import { safeErrorMessage } from '#lib/server/log.js';

const ADMIN_PATH = '/admin';
const AUTH_PATH = '/api/auth';

function matchesPath(pathname: string, base: string): boolean {
	return pathname === base || pathname.startsWith(`${base}/`);
}

function notConfigured(): Response {
	return new Response('Sign-in is temporarily unavailable. Please try again later.', {
		status: 503,
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'no-store'
		}
	});
}

function withNoStore(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('cache-control', 'no-store');
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.session = null;
	event.locals.user = null;

	// Prerendering and build analysis run without request context or backend
	// configuration; public pages must render in that state.
	if (building) return resolve(event);

	const { pathname } = event.url;

	if (matchesPath(pathname, AUTH_PATH)) {
		if (!isServerConfigured()) return notConfigured();

		try {
			return withNoStore(await getAuth().handler(event.request));
		} catch (cause) {
			console.error('Authentication handler failed:', safeErrorMessage(cause));
			return new Response('Sign-in is temporarily unavailable. Please try again later.', {
				status: 500,
				headers: {
					'content-type': 'text/plain; charset=utf-8',
					'cache-control': 'no-store'
				}
			});
		}
	}

	const isAdmin = matchesPath(pathname, ADMIN_PATH);
	if (isAdmin) {
		event.setHeaders({ 'cache-control': 'no-store' });

		if (isServerConfigured()) {
			try {
				const result = await getAuth().api.getSession({ headers: event.request.headers });
				event.locals.session = result?.session ?? null;
				event.locals.user = result?.user ?? null;
			} catch (cause) {
				// A database/configuration failure must fail closed (treated as
				// signed out) rather than crash the public site or leak details.
				console.error('Failed to read organiser session:', safeErrorMessage(cause));
			}
		}
	}

	const response = await resolve(event);
	if (isAdmin && !response.headers.has('cache-control')) {
		response.headers.set('cache-control', 'no-store');
	}
	return response;
};
