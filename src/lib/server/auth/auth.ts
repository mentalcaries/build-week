import { betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { magicLink } from 'better-auth/plugins';
import type { Database } from '../db/client.js';
import * as schema from '../db/schema/index.js';
import type { ServerEnv } from '../env-schema.js';
import {
	createResendMagicLinkSender,
	MAGIC_LINK_EXPIRY_MINUTES,
	type MagicLinkSender
} from './email.js';
import { buildMagicLinkLandingUrl } from './magic-link-url.js';
import { safeErrorMessage } from '../log.js';
import { isOrganiserEmail, normalizeEmail } from './organisers.js';
import { consumeRateLimit, createRateLimitKey, MAGIC_LINK_EMAIL_RATE_LIMIT } from './rate-limit.js';

export { buildMagicLinkLandingUrl } from './magic-link-url.js';

/** Loose shape check only; the endpoint's own Zod schema reports invalid emails. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface CreateAuthOptions {
	env: ServerEnv;
	db: Database;
	/** Injectable for tests; production uses Resend. */
	deliverMagicLink?: MagicLinkSender;
	/** Override for unit tests that need deterministic time. */
	now?: () => number;
}

export function createAuth({ env, db, deliverMagicLink, now = Date.now }: CreateAuthOptions) {
	const deliver = deliverMagicLink ?? createResendMagicLinkSender(env);

	return betterAuth({
		appName: 'Build Week',
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		basePath: '/api/auth',
		trustedOrigins: [env.BETTER_AUTH_URL],
		database: drizzleAdapter(db, {
			provider: 'pg',
			schema,
			// The HTTP driver does not expose interactive transactions. Adapter
			// operations are safe without them; keep this explicit.
			transaction: false
		}),
		emailAndPassword: {
			enabled: false
		},
		session: {
			expiresIn: 60 * 60 * 24 * 7,
			updateAge: 60 * 60 * 24
		},
		rateLimit: {
			enabled: true,
			// Production Workers have no shared memory across isolates, so store
			// buckets in Postgres. Direct /api/auth requests are covered here; the
			// SvelteKit login action and sendMagicLink add email/IP buckets too.
			storage: 'database',
			window: 60,
			max: 120,
			customRules: {
				// The magic-link plugin's rule matches /sign-in/magic-link and
				// /magic-link/verify; custom rules are applied last and win. Keep
				// verification attempts generous for shared IPs while bounded.
				'/magic-link/verify': { window: 60, max: 20 }
			}
		},
		advanced: {
			// Cloudflare sets CF-Connecting-IP. x-forwarded-for is a local-dev fallback.
			ipAddress: {
				ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for']
			},
			useSecureCookies: env.BETTER_AUTH_URL.startsWith('https://')
		},
		hooks: {
			before: createAuthMiddleware(async (ctx) => {
				if (ctx.path !== '/sign-in/magic-link') return;
				const rawEmail = (ctx.body as { email?: unknown } | undefined)?.email;
				if (typeof rawEmail !== 'string') return;
				const email = normalizeEmail(rawEmail);
				if (!EMAIL_SHAPE.test(email)) return;
				if (await isOrganiserEmail(db, email)) return;

				// Non-organisers get the same generic success as known organisers,
				// but no verification row is created and no email is sent. This
				// closes the direct /api/auth/sign-in/magic-link endpoint too.
				return ctx.json({ status: true });
			})
		},
		plugins: [
			magicLink({
				expiresIn: MAGIC_LINK_EXPIRY_MINUTES * 60,
				storeToken: 'hashed',
				disableSignUp: true,
				// Effective rule for direct /api/auth/sign-in/magic-link requests:
				// this plugin rule overrides Better Auth's built-in /sign-in rule.
				// Verify is overridden by rateLimit.customRules above.
				rateLimit: { window: 15 * 60, max: 5 },
				sendMagicLink: async ({ email, url }) => {
					const normalized = normalizeEmail(email);

					try {
						// Critical allow-list gate: Better Auth calls sendMagicLink before
						// checking eligibility, so non-organisers must never receive mail.
						if (!(await isOrganiserEmail(db, normalized))) return;

						const emailKey = await createRateLimitKey(
							env.BETTER_AUTH_SECRET,
							'magic-link-email',
							normalized
						);
						const limit = await consumeRateLimit(db, emailKey, MAGIC_LINK_EMAIL_RATE_LIMIT, now());
						if (!limit.allowed) return;

						await deliver({
							to: normalized,
							url: buildMagicLinkLandingUrl(url, env.BETTER_AUTH_URL)
						});
					} catch (cause) {
						// Swallow delivery/rate-limit failures so request responses stay
						// generic and never reveal whether the address is an organiser.
						console.error('Failed to deliver an organiser magic link:', safeErrorMessage(cause));
					}
				}
			})
		]
	});
}

export type Auth = ReturnType<typeof createAuth>;
