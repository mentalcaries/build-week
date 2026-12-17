import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { validateWorkerSecrets, WorkerSecretsError } from '../src/lib/server/worker-secrets.js';

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
	return (
		error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'ENOENT'
	);
}

const file = resolve(process.argv[2] ?? process.env.WORKER_SECRETS_FILE ?? '.env.worker');

try {
	const parsed = parse(readFileSync(file));
	const env = validateWorkerSecrets(parsed);
	console.log(
		`Worker secrets file validated (${file}): ${Object.keys(env).length} runtime variables, no unexpected keys.`
	);
} catch (error) {
	if (isMissingFileError(error)) {
		console.error(`Worker secrets file not found: ${file}`);
		console.error(
			'Create it with only DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, RESEND_API_KEY, and EMAIL_FROM.'
		);
	} else if (error instanceof WorkerSecretsError) {
		console.error('Worker secrets file is not safe to deploy:');
		for (const issue of error.issues) console.error(`  - ${issue}`);
		console.error(
			'Only create the file with the five runtime variables; do not upload DATABASE_DIRECT_URL or INITIAL_ADMIN_EMAIL.'
		);
	} else {
		console.error(
			'Failed to read the Worker secrets file:',
			error instanceof Error ? error.message : 'unknown error'
		);
	}
	process.exitCode = 1;
}
