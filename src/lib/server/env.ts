import * as runtimeEnv from '$app/env/private';
import { parseServerEnv, type ServerEnv } from './env-schema.js';

let cachedServerEnv: ServerEnv | null = null;
let cachedConfigured: boolean | null = null;

function readRuntimeEnv(): Record<string, string | undefined> {
	// SvelteKit 3 only exposes variables declared in `src/env.ts`; list them
	// explicitly so the pure schema parser receives a plain string map.
	return {
		DATABASE_URL: runtimeEnv.DATABASE_URL,
		BETTER_AUTH_SECRET: runtimeEnv.BETTER_AUTH_SECRET,
		BETTER_AUTH_URL: runtimeEnv.BETTER_AUTH_URL,
		RESEND_API_KEY: runtimeEnv.RESEND_API_KEY,
		EMAIL_FROM: runtimeEnv.EMAIL_FROM
	};
}

/**
 * Parse and cache the runtime server environment on first use. Nothing is read
 * or validated at import time, so prerendering public pages never needs the
 * backend variables to be present.
 */
export function getServerEnv(): ServerEnv {
	cachedServerEnv ??= parseServerEnv(readRuntimeEnv());
	return cachedServerEnv;
}

/**
 * Whether all runtime variables needed for authentication and database access
 * are present and valid. Public prerendered pages never need this, so they keep
 * working before the backend is configured.
 */
export function isServerConfigured(): boolean {
	if (cachedConfigured === null) {
		try {
			getServerEnv();
			cachedConfigured = true;
		} catch {
			cachedConfigured = false;
		}
	}
	return cachedConfigured;
}

export function resetServerEnvForTests(): void {
	cachedServerEnv = null;
	cachedConfigured = null;
}
