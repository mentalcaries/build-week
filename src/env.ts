import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Runtime environment variables exposed to server code via `$app/env/private`.
 *
 * SvelteKit 3 replaces `$env/dynamic/private` with explicit declarations in
 * `src/env.ts`; only variables listed here are visible to the server at
 * runtime (from `.env` in dev, Worker secret bindings in production).
 *
 * Every variable is declared optional so the app boots, prerenders public
 * pages, and fails closed when the backend is not configured. Validation and
 * lazy caching live in `src/lib/server/env.ts`; `DATABASE_DIRECT_URL` and
 * `INITIAL_ADMIN_EMAIL` are intentionally absent because they are only read by
 * local tooling (`drizzle.config.ts`, `scripts/provision-admin.ts`).
 */
export const variables = defineEnvVars({
	DATABASE_URL: { schema: (value) => value },
	BETTER_AUTH_SECRET: { schema: (value) => value },
	BETTER_AUTH_URL: { schema: (value) => value },
	RESEND_API_KEY: { schema: (value) => value },
	EMAIL_FROM: { schema: (value) => value }
});
