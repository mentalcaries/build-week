import type { RequestHandler } from './$types';
import { getAuth } from '#lib/server/auth/instance.js';
import { isServerConfigured } from '#lib/server/env.js';

// In normal requests hooks.server.ts handles /api/auth/* before routing. This
// endpoint keeps the auth surface explicit and works for direct handler tests.
function handleAuth(request: Request): Promise<Response> | Response {
	if (!isServerConfigured()) {
		return new Response('Authentication is not configured on this deployment.', {
			status: 503,
			headers: {
				'content-type': 'text/plain; charset=utf-8',
				'cache-control': 'no-store'
			}
		});
	}
	return getAuth().handler(request);
}

export const GET: RequestHandler = ({ request }) => handleAuth(request);

export const POST: RequestHandler = ({ request }) => handleAuth(request);
