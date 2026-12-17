import { parseServerEnv, ServerEnvError, type ServerEnv } from './env-schema.js';

/**
 * The only variables that may be uploaded to the Worker as secrets. Local-only
 * values (`DATABASE_DIRECT_URL`, `INITIAL_ADMIN_EMAIL`) must stay out of the
 * deployment secrets file: `cf deploy --secrets-file` uploads every key in the
 * file as a Worker secret, regardless of what is declared in the config.
 */
export const WORKER_RUNTIME_SECRET_NAMES = [
	'DATABASE_URL',
	'BETTER_AUTH_SECRET',
	'BETTER_AUTH_URL',
	'RESEND_API_KEY',
	'EMAIL_FROM'
] as const;

const allowedKeys = new Set<string>(WORKER_RUNTIME_SECRET_NAMES);

export class WorkerSecretsError extends Error {
	readonly issues: string[];

	constructor(issues: string[]) {
		super(`Worker secrets file is not safe to deploy:\n- ${issues.join('\n- ')}`);
		this.name = 'WorkerSecretsError';
		this.issues = issues;
	}
}

/**
 * Validate a parsed Worker secrets file before `cf deploy --secrets-file`.
 * Rejects unexpected keys (such as the direct database URL or the initial
 * admin email), missing variables, and malformed values. Error messages never
 * include secret values.
 */
export function validateWorkerSecrets(source: Record<string, string | undefined>): ServerEnv {
	const unexpected = Object.keys(source).filter((key) => !allowedKeys.has(key));
	const issues: string[] = [];

	if (unexpected.length > 0) {
		issues.push(
			`Unexpected key${unexpected.length === 1 ? '' : 's'}: ${unexpected.join(', ')}. Only ${WORKER_RUNTIME_SECRET_NAMES.join(', ')} may be uploaded to the Worker.`
		);
	}

	let env: ServerEnv | null = null;
	try {
		env = parseServerEnv(source);
	} catch (error) {
		if (error instanceof ServerEnvError) issues.push(...error.issues);
		else throw error;
	}

	if (issues.length > 0 || !env) throw new WorkerSecretsError(issues);
	return env;
}
