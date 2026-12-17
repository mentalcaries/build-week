import { describe, expect, it } from 'vitest';
import {
	validateWorkerSecrets,
	WorkerSecretsError,
	WORKER_RUNTIME_SECRET_NAMES
} from './worker-secrets.js';

const valid = {
	DATABASE_URL:
		'postgresql://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech/build_week?sslmode=require',
	BETTER_AUTH_SECRET: 'a-test-secret-that-is-at-least-32-characters',
	BETTER_AUTH_URL: 'https://buildweek.example.org',
	RESEND_API_KEY: 're_TestKey1234567890',
	EMAIL_FROM: 'Build Week <noreply@buildweek.example.org>'
};

describe('validateWorkerSecrets', () => {
	it('accepts exactly the five runtime variables', () => {
		expect(WORKER_RUNTIME_SECRET_NAMES).toHaveLength(5);
		expect(validateWorkerSecrets(valid)).toEqual({
			...valid,
			RESEND_API_KEY: valid.RESEND_API_KEY.trim()
		});
	});

	it('rejects local-only keys that must never be uploaded to the Worker', () => {
		const withLocalOnly = {
			...valid,
			DATABASE_DIRECT_URL: 'postgresql://user:pass@ep-cool.us-east-2.aws.neon.tech/build_week',
			INITIAL_ADMIN_EMAIL: 'organiser@buildweek.org'
		};

		let thrown: unknown;
		try {
			validateWorkerSecrets(withLocalOnly);
		} catch (error) {
			thrown = error;
		}
		expect(thrown).toBeInstanceOf(WorkerSecretsError);
		const issues = (thrown as WorkerSecretsError).issues.join('\n');
		expect(issues).toContain('DATABASE_DIRECT_URL');
		expect(issues).toContain('INITIAL_ADMIN_EMAIL');
		expect(issues).not.toContain(valid.DATABASE_URL);
		expect(issues).not.toContain(valid.RESEND_API_KEY);
		expect(issues).not.toContain(valid.BETTER_AUTH_SECRET);
	});

	it('reports missing variables without including values', () => {
		const missingKey: Record<string, string | undefined> = { ...valid };
		delete missingKey.RESEND_API_KEY;
		let thrown: unknown;
		try {
			validateWorkerSecrets(missingKey);
		} catch (error) {
			thrown = error;
		}
		expect(thrown).toBeInstanceOf(WorkerSecretsError);
		const issues = (thrown as WorkerSecretsError).issues.join('\n');
		expect(issues).toContain('RESEND_API_KEY');
		expect(issues).not.toContain(valid.BETTER_AUTH_SECRET);
	});

	it('rejects placeholder and malformed values', () => {
		expect(() =>
			validateWorkerSecrets({
				...valid,
				DATABASE_URL:
					'postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require',
				BETTER_AUTH_URL: 'https://buildweek.example.org/path'
			})
		).toThrow(WorkerSecretsError);
		expect(() => validateWorkerSecrets({ ...valid, BETTER_AUTH_SECRET: 'too-short' })).toThrow(
			WorkerSecretsError
		);
		expect(() =>
			validateWorkerSecrets({ ...valid, EMAIL_FROM: 'Build Week <noreply@example.com>' })
		).toThrow(WorkerSecretsError);
	});
});
