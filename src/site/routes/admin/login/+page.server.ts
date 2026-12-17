import { fail, isRedirect, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { getAuth } from '#lib/server/auth/instance.js';
import {
	consumeRateLimit,
	createRateLimitKey,
	MAGIC_LINK_IP_RATE_LIMIT
} from '#lib/server/auth/rate-limit.js';
import { getOrganiser } from '#lib/server/auth/session.js';
import { getDb } from '#lib/server/db/index.js';
import { getServerEnv, isServerConfigured } from '#lib/server/env.js';
import { safeErrorMessage } from '#lib/server/log.js';
import type { Actions, PageServerLoad } from './$types';

const emailSchema = z
	.string()
	.trim()
	.toLowerCase()
	.pipe(z.email({ error: 'Enter a valid organiser email address.' }));

const invalidLinkMessage =
	'That sign-in link is invalid, expired, or has already been used. Request a new one.';

const linkErrors: Record<string, string> = {
	unavailable: 'Sign-in is temporarily unavailable. Please try again later.',
	link: invalidLinkMessage,
	// Better Auth overwrites `error=link` on errorCallbackURL with its code.
	INVALID_TOKEN: invalidLinkMessage,
	access: 'That account does not have organiser access.'
};

export const load: PageServerLoad = async ({ locals, url }) => {
	const configured = isServerConfigured();

	if (configured && locals.session) {
		try {
			const organiser = await getOrganiser(locals);
			if (organiser) redirect(303, '/admin');
		} catch (cause) {
			if (isRedirect(cause)) throw cause;
			// Database unavailable: keep showing the sign-in form.
			console.error('Failed to check organiser access on login page:', safeErrorMessage(cause));
		}
	}

	const errorCode = url.searchParams.get('error');

	return {
		configured,
		sent: url.searchParams.get('sent') === '1',
		error: errorCode
			? (linkErrors[errorCode] ?? 'Sign in could not be completed. Request a new link.')
			: null
	};
};

export const actions = {
	default: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const rawEmail = form.get('email');
		const rawValue = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';

		const parsed = emailSchema.safeParse(rawValue);
		if (!parsed.success) {
			return fail(400, {
				email: rawValue,
				error: 'Enter a valid organiser email address.'
			});
		}

		const email = parsed.data;

		if (!isServerConfigured()) {
			return fail(503, {
				email,
				error: 'Sign-in is temporarily unavailable. Please try again later.'
			});
		}

		try {
			const env = getServerEnv();
			let ip = 'unknown';
			try {
				const address = getClientAddress();
				if (typeof address === 'string' && address.trim()) ip = address.trim();
			} catch {
				// Keep the shared bucket if the adapter cannot determine an address.
			}

			const ipKey = await createRateLimitKey(env.BETTER_AUTH_SECRET, 'magic-link-ip', ip);
			const limit = await consumeRateLimit(getDb(), ipKey, MAGIC_LINK_IP_RATE_LIMIT);
			if (!limit.allowed) {
				const minutes = Math.max(1, Math.ceil(limit.retryAfterSeconds / 60));
				return fail(429, {
					email,
					error: `Too many sign-in requests. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`
				});
			}

			// Better Auth only emails addresses that sendMagicLink confirms are
			// organisers, does not create new users, and silently ignores unknown
			// addresses. The response below is identical in every case.
			await getAuth().api.signInMagicLink({
				body: {
					email,
					callbackURL: '/admin',
					errorCallbackURL: '/admin/login?error=link'
				},
				headers: request.headers
			});
		} catch (cause) {
			// Log only a redacted message, never the URL, token, or credentials.
			console.error('Failed to request an organiser magic link:', safeErrorMessage(cause));
		}

		redirect(303, '/admin/login?sent=1');
	}
} satisfies Actions;
