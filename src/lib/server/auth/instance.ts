import { getDb } from '../db/index.js';
import { getServerEnv } from '../env.js';
import { createAuth, type Auth } from './auth.js';

let auth: Auth | null = null;

/**
 * Lazy process-wide Better Auth instance. Kept separate from `createAuth` so
 * the auth factory stays importable in unit tests without SvelteKit's virtual
 * `$app/env/private` module.
 */
export function getAuth(): Auth {
	auth ??= createAuth({ env: getServerEnv(), db: getDb() });
	return auth;
}

export function resetAuthForTests(): void {
	auth = null;
}
