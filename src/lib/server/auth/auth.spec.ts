import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { organisers, user } from '../db/schema/index.js';
import type { ServerEnv } from '../env-schema.js';
import { createAuth } from './auth.js';

const testEnv: ServerEnv = {
	DATABASE_URL: 'postgresql://user:pass@localhost:5432/build_week',
	BETTER_AUTH_SECRET: 'test-secret-value-that-is-32-characters',
	BETTER_AUTH_URL: 'https://buildweek.example.org',
	RESEND_API_KEY: 're_TestKey1234567890',
	EMAIL_FROM: 'Build Week <noreply@buildweek.example.org>'
};

const dialect = new PgDialect();

function createAuthDb(organiserEmails: string[]) {
	let insertAttempts = 0;

	const db = {
		select() {
			return {
				from(table: unknown) {
					if (table !== organisers) throw new Error('Unexpected select table.');
					return {
						innerJoin(other: unknown) {
							if (other !== user) throw new Error('Unexpected join table.');
							return {
								where(condition: unknown) {
									return {
										limit: () => {
											const { sql: text, params } = dialect.sqlToQuery(condition as never);
											expect(text).toContain('"user"."email"');
											return Promise.resolve(
												organiserEmails.includes(String(params[0]))
													? [{ userId: 'organiser-user' }]
													: []
											);
										}
									};
								}
							};
						}
					};
				}
			};
		},
		insert() {
			insertAttempts += 1;
			throw new Error('drizzle-write-attempted');
		}
	};

	return {
		db: db as unknown as Database,
		get insertAttempts() {
			return insertAttempts;
		}
	};
}

describe('createAuth', () => {
	it('builds a Better Auth instance with magic-link and session APIs', () => {
		const { db } = createAuthDb([]);
		const auth = createAuth({
			env: testEnv,
			db,
			deliverMagicLink: () => Promise.resolve()
		});

		expect(typeof auth.handler).toBe('function');
		expect(typeof auth.api.signInMagicLink).toBe('function');
		expect(typeof auth.api.magicLinkVerify).toBe('function');
		expect(typeof auth.api.getSession).toBe('function');
		expect(typeof auth.api.signOut).toBe('function');
		expect(auth.options.basePath).toBe('/api/auth');
	});

	it('returns generic success for a non-organiser without creating a verification row or sending mail', async () => {
		const fake = createAuthDb([]);
		let delivered = 0;
		const auth = createAuth({
			env: testEnv,
			db: fake.db,
			deliverMagicLink: () => {
				delivered += 1;
				return Promise.resolve();
			}
		});

		const result = await auth.api.signInMagicLink({
			body: {
				email: 'Stranger@BuildWeek.org',
				callbackURL: '/admin',
				errorCallbackURL: '/admin/login?error=link'
			},
			headers: new Headers({ origin: 'https://buildweek.example.org' })
		});

		expect(result).toEqual({ status: true });
		expect(fake.insertAttempts).toBe(0);
		expect(delivered).toBe(0);
	});

	it('lets a provisioned organiser through the before hook to issue a verification row', async () => {
		const fake = createAuthDb(['organiser@buildweek.org']);
		let delivered = 0;
		const auth = createAuth({
			env: testEnv,
			db: fake.db,
			deliverMagicLink: () => {
				delivered += 1;
				return Promise.resolve();
			}
		});

		await expect(
			auth.api.signInMagicLink({
				body: { email: 'Organiser@BuildWeek.org' },
				headers: new Headers({ origin: 'https://buildweek.example.org' })
			})
		).rejects.toThrow();

		expect(fake.insertAttempts).toBeGreaterThan(0);
		expect(delivered).toBe(0);
	});
});
