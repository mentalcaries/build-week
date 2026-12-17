import { describe, expect, it } from 'vitest';
import {
	parseEnv,
	parseProvisionEnv,
	parseServerEnv,
	provisionEnvSchema,
	ServerEnvError
} from './env-schema.js';

const validEnv = {
	DATABASE_URL:
		'postgresql://app_user:s3cretPass@ep-cool-name-123-pooler.us-east-2.aws.neon.tech/build_week?sslmode=require',
	DATABASE_DIRECT_URL:
		'postgresql://app_user:s3cretPass@ep-cool-name-123.us-east-2.aws.neon.tech/build_week?sslmode=require',
	BETTER_AUTH_SECRET: 'k'.repeat(48),
	BETTER_AUTH_URL: 'https://buildweek.example.org',
	RESEND_API_KEY: 're_ValidLookingKey1234567890',
	EMAIL_FROM: 'Build Week <noreply@buildweek.example.org>'
};

function expectEnvError(run: () => unknown): ServerEnvError {
	try {
		run();
	} catch (error) {
		expect(error).toBeInstanceOf(ServerEnvError);
		return error as ServerEnvError;
	}
	throw new Error('Expected environment parsing to fail.');
}

describe('parseServerEnv', () => {
	it('accepts a complete runtime environment and normalises values', () => {
		const parsed = parseServerEnv({
			...validEnv,
			BETTER_AUTH_URL: '  https://buildweek.example.org/  ',
			EMAIL_FROM: '  Build Week <noreply@buildweek.example.org>  '
		});

		expect(parsed.BETTER_AUTH_URL).toBe('https://buildweek.example.org');
		expect(parsed.EMAIL_FROM).toBe('Build Week <noreply@buildweek.example.org>');
		expect(parsed.DATABASE_URL).toBe(validEnv.DATABASE_URL);
	});

	it('does not require local-only variables such as DATABASE_DIRECT_URL or INITIAL_ADMIN_EMAIL', () => {
		const runtimeOnly: Record<string, string> = { ...validEnv };
		delete runtimeOnly.DATABASE_DIRECT_URL;
		runtimeOnly.INITIAL_ADMIN_EMAIL = 'organiser@buildweek.org';
		const parsed = parseServerEnv(runtimeOnly);

		expect(parsed).not.toHaveProperty('DATABASE_DIRECT_URL');
		expect(parsed).not.toHaveProperty('INITIAL_ADMIN_EMAIL');
		expect(parsed.DATABASE_URL).toBe(validEnv.DATABASE_URL);
	});

	it('accepts http localhost and a plain sender address', () => {
		const parsed = parseServerEnv({
			...validEnv,
			BETTER_AUTH_URL: 'http://localhost:4000',
			EMAIL_FROM: 'noreply@buildweek.example.org'
		});

		expect(parsed.BETTER_AUTH_URL).toBe('http://localhost:4000');
		expect(parsed.EMAIL_FROM).toBe('noreply@buildweek.example.org');
	});

	it('reports every missing required variable without echoing input', () => {
		const error = expectEnvError(() => parseServerEnv({}));

		expect(error.issues).toEqual([
			'DATABASE_URL: DATABASE_URL is required.',
			'BETTER_AUTH_SECRET: BETTER_AUTH_SECRET is required.',
			'BETTER_AUTH_URL: BETTER_AUTH_URL is required.',
			'RESEND_API_KEY: RESEND_API_KEY is required.',
			'EMAIL_FROM: EMAIL_FROM is required.'
		]);
	});

	it.each([
		['mysql://user:pass@host/db', 'must start with postgres:// or postgresql://'],
		['https://user:pass@host/db', 'must start with postgres:// or postgresql://'],
		['postgresql://user:pass@host', 'must be a valid Postgres connection string'],
		[
			'postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DBNAME?sslmode=require',
			'still contains a placeholder'
		],
		['not a url', 'must start with postgres:// or postgresql://']
	])('rejects invalid Postgres URLs: %s', (DATABASE_URL, message) => {
		const error = expectEnvError(() => parseServerEnv({ ...validEnv, DATABASE_URL }));

		expect(error.message).toContain(message);
		expect(error.message).not.toContain('s3cretPass');
	});

	it('accepts postgres:// schemes and pooled/direct Neon query strings', () => {
		expect(() =>
			parseServerEnv({
				...validEnv,
				DATABASE_URL:
					'postgres://user:pass@ep-x-pooler.eu-central-1.aws.neon.tech/db?sslmode=require&channel_binding=require'
			})
		).not.toThrow();
	});

	it('rejects secrets that are too short or placeholders, without echoing them', () => {
		const shortSecret = 'short-secret-value';
		const error = expectEnvError(() =>
			parseServerEnv({ ...validEnv, BETTER_AUTH_SECRET: shortSecret })
		);
		expect(error.message).toContain('at least 32 characters');
		expect(error.message).not.toContain(shortSecret);

		const placeholder = expectEnvError(() =>
			parseServerEnv({ ...validEnv, BETTER_AUTH_SECRET: 'replace-with-openssl-rand-base64-32' })
		);
		expect(placeholder.message).toContain('placeholder');
	});

	it.each([
		['https://buildweek.example.org/app', 'origin without a path'],
		['https://buildweek.example.org/?a=1', 'origin without a path'],
		['https://buildweek.example.org/#hash', 'origin without a path'],
		['ftp://buildweek.example.org', 'http(s) URL'],
		['not-a-url', 'http(s) URL']
	])('rejects invalid BETTER_AUTH_URL %s', (BETTER_AUTH_URL, message) => {
		const error = expectEnvError(() => parseServerEnv({ ...validEnv, BETTER_AUTH_URL }));
		expect(error.message).toContain(message);
	});

	it('rejects Resend placeholder keys', () => {
		const error = expectEnvError(() =>
			parseServerEnv({ ...validEnv, RESEND_API_KEY: 're_replace_with_your_resend_api_key' })
		);
		expect(error.message).toContain('RESEND_API_KEY still contains a placeholder');
	});

	it.each([
		['Build Week', 'must be an email address'],
		['Build Week <not-an-email>', 'must be an email address'],
		['Build Week <noreply@example.com>', 'example.com placeholder'],
		['noreply@example.com', 'example.com placeholder'],
		['Build Week\r\nBcc: other@buildweek.example.org', 'cannot contain line breaks']
	])('rejects invalid EMAIL_FROM %j', (EMAIL_FROM, message) => {
		const error = expectEnvError(() => parseServerEnv({ ...validEnv, EMAIL_FROM }));
		expect(error.message).toContain(message);
	});
});

describe('parseProvisionEnv', () => {
	it('only requires the provisioning variables and normalises the email', () => {
		const parsed = parseProvisionEnv({
			DATABASE_DIRECT_URL: validEnv.DATABASE_DIRECT_URL,
			INITIAL_ADMIN_EMAIL: '  Organiser@BuildWeek.org  '
		});

		expect(parsed).toEqual({
			DATABASE_DIRECT_URL: validEnv.DATABASE_DIRECT_URL,
			INITIAL_ADMIN_EMAIL: 'organiser@buildweek.org'
		});
	});

	it('rejects missing provisioning variables and example.com placeholders', () => {
		const missing = expectEnvError(() => parseProvisionEnv({}));
		expect(missing.issues).toEqual([
			'DATABASE_DIRECT_URL: DATABASE_DIRECT_URL is required.',
			'INITIAL_ADMIN_EMAIL: INITIAL_ADMIN_EMAIL is required.'
		]);

		const placeholder = expectEnvError(() =>
			parseProvisionEnv({
				DATABASE_DIRECT_URL: validEnv.DATABASE_DIRECT_URL,
				INITIAL_ADMIN_EMAIL: 'you@example.com'
			})
		);
		expect(placeholder.message).toContain(
			'INITIAL_ADMIN_EMAIL still uses an example.com placeholder'
		);
		expect(placeholder.message).not.toContain('you@example.com');
	});

	it('parseEnv validates using the supplied schema', () => {
		const parsed = parseEnv(provisionEnvSchema, {
			DATABASE_DIRECT_URL: validEnv.DATABASE_DIRECT_URL,
			INITIAL_ADMIN_EMAIL: 'Organiser@BuildWeek.org'
		});
		expect(parsed.INITIAL_ADMIN_EMAIL).toBe('organiser@buildweek.org');
	});
});
