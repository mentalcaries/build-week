import { z } from 'zod';

export class ServerEnvError extends Error {
	readonly issues: string[];

	constructor(issues: string[]) {
		super(`Invalid server environment:\n- ${issues.join('\n- ')}`);
		this.name = 'ServerEnvError';
		this.issues = issues;
	}
}

function postgresUrl(variable: string) {
	return z
		.string({ error: `${variable} is required.` })
		.trim()
		.min(1, `${variable} is required.`)
		.refine(
			(value) => /^postgres(?:ql)?:\/\//.test(value),
			`${variable} must start with postgres:// or postgresql://.`
		)
		.refine((value) => {
			try {
				const url = new URL(value);
				return Boolean(url.hostname && url.pathname.replaceAll('/', ''));
			} catch {
				return false;
			}
		}, `${variable} must be a valid Postgres connection string.`)
		.refine(
			(value) => !/USER:PASSWORD|HOST-pooler|HOST\.REGION|replace-with/i.test(value),
			`${variable} still contains a placeholder. Copy the connection string from Neon.`
		);
}

const email = (variable: string) =>
	z
		.string({ error: `${variable} is required.` })
		.trim()
		.toLowerCase()
		.pipe(z.email({ error: `${variable} must be a valid email address.` }))
		.refine(
			(value) => !value.endsWith('@example.com'),
			`${variable} still uses an example.com placeholder.`
		);

const betterAuthUrl = z
	.string({ error: 'BETTER_AUTH_URL is required.' })
	.trim()
	.min(1, 'BETTER_AUTH_URL is required.')
	.pipe(z.url({ protocol: /^https?$/, error: 'BETTER_AUTH_URL must be an http(s) URL.' }))
	.transform((value, context) => {
		const url = new URL(value);
		if (url.pathname !== '/' || url.search || url.hash) {
			context.addIssue({
				code: 'custom',
				message: 'BETTER_AUTH_URL must be an origin without a path, query, or hash.'
			});
			return z.NEVER;
		}
		return url.origin;
	});

const betterAuthSecret = z
	.string({ error: 'BETTER_AUTH_SECRET is required.' })
	.min(
		32,
		'BETTER_AUTH_SECRET must be at least 32 characters. Generate one with `openssl rand -base64 32`.'
	)
	.refine(
		(value) => !/replace-with/i.test(value),
		'BETTER_AUTH_SECRET still contains a placeholder.'
	);

const resendApiKey = z
	.string({ error: 'RESEND_API_KEY is required.' })
	.trim()
	.min(10, 'RESEND_API_KEY is required.')
	.refine(
		(value) => !/replace|your_resend/i.test(value),
		'RESEND_API_KEY still contains a placeholder.'
	);

const emailFrom = z
	.string({ error: 'EMAIL_FROM is required.' })
	.trim()
	.min(3, 'EMAIL_FROM is required.')
	.refine(
		(value) => !/[\r\n]/.test(value),
		'EMAIL_FROM must be a single line and cannot contain line breaks.'
	)
	.refine(
		(value) => /<[^<>\s]+@[^<>\s]+>$|^[^<>\s]+@[^<>\s]+$/.test(value),
		'EMAIL_FROM must be an email address, optionally in the form `Build Week <name@domain>`.'
	)
	.refine(
		(value) => !/@example\.com>?$/i.test(value),
		'EMAIL_FROM still uses an example.com placeholder.'
	);

export const databaseEnvSchema = z.object({
	DATABASE_URL: postgresUrl('DATABASE_URL'),
	DATABASE_DIRECT_URL: postgresUrl('DATABASE_DIRECT_URL')
});

export const authEnvSchema = z.object({
	BETTER_AUTH_SECRET: betterAuthSecret,
	BETTER_AUTH_URL: betterAuthUrl,
	RESEND_API_KEY: resendApiKey,
	EMAIL_FROM: emailFrom
});

// Only runtime variables belong here. DATABASE_DIRECT_URL is local-only (migrations
// and provisioning) and must never be required by the deployed Worker.
export const serverEnvSchema = z.object({
	DATABASE_URL: postgresUrl('DATABASE_URL'),
	...authEnvSchema.shape
});

export const migrationEnvSchema = databaseEnvSchema.pick({ DATABASE_DIRECT_URL: true });

export const provisionEnvSchema = migrationEnvSchema.extend({
	INITIAL_ADMIN_EMAIL: email('INITIAL_ADMIN_EMAIL')
});

export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ProvisionEnv = z.infer<typeof provisionEnvSchema>;

function formatIssues(error: z.ZodError): string[] {
	return error.issues.map((issue) => {
		const path = issue.path.join('.');
		return path ? `${path}: ${issue.message}` : issue.message;
	});
}

export function parseEnv<Schema extends z.ZodType>(
	schema: Schema,
	source: Record<string, string | undefined>
): z.infer<Schema> {
	const result = schema.safeParse(source);
	if (!result.success) throw new ServerEnvError(formatIssues(result.error));
	return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
	return parseEnv(serverEnvSchema, source);
}

export function parseProvisionEnv(source: Record<string, string | undefined>): ProvisionEnv {
	return parseEnv(provisionEnvSchema, source);
}
