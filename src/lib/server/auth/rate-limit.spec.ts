import { createHmac } from 'node:crypto';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { rateLimit } from '../db/schema/index.js';
import { consumeRateLimit, createRateLimitKey, type RateLimitRule } from './rate-limit.js';

const secret = 'test-secret-that-is-long-enough-for-hmac';

describe('createRateLimitKey', () => {
	it('is deterministic and matches HMAC-SHA-256 of scope:value', async () => {
		const key = await createRateLimitKey(secret, 'magic-link-email', 'organiser@buildweek.org');
		const expected = createHmac('sha256', secret)
			.update('magic-link-email:organiser@buildweek.org')
			.digest('hex');

		expect(key).toBe(`app:magic-link-email:${expected}`);
		expect(await createRateLimitKey(secret, 'magic-link-email', 'organiser@buildweek.org')).toBe(
			key
		);
		expect(key).toMatch(/^app:magic-link-(email|ip):[0-9a-f]{64}$/);
	});

	it('does not contain the raw email or IP address', async () => {
		const email = 'organiser@buildweek.org';
		const ip = '203.0.113.42';
		const emailKey = await createRateLimitKey(secret, 'magic-link-email', email);
		const ipKey = await createRateLimitKey(secret, 'magic-link-ip', ip);

		expect(emailKey).not.toContain(email);
		expect(emailKey).not.toContain('organiser');
		expect(ipKey).not.toContain(ip);
		expect(ipKey).not.toContain('203');
	});

	it('separates buckets by scope, value, and secret', async () => {
		const emailKey = await createRateLimitKey(
			secret,
			'magic-link-email',
			'organiser@buildweek.org'
		);
		const ipKey = await createRateLimitKey(secret, 'magic-link-ip', 'organiser@buildweek.org');
		const otherValue = await createRateLimitKey(secret, 'magic-link-email', 'other@buildweek.org');
		const otherSecret = await createRateLimitKey(
			'another-secret-value',
			'magic-link-email',
			'organiser@buildweek.org'
		);

		expect(new Set([emailKey, ipKey, otherValue, otherSecret]).size).toBe(4);
	});
});

interface CapturedUpsert {
	values?: Record<string, unknown>;
	conflict?: {
		target?: unknown;
		set?: { count?: unknown; lastRequest?: unknown };
	};
}

function createFakeDatabase(row: { count: number; lastRequest: number }) {
	const captured: CapturedUpsert = {};
	const db = {
		insert(table: unknown) {
			expect(table).toBe(rateLimit);
			return {
				values(values: Record<string, unknown>) {
					captured.values = values;
					return {
						onConflictDoUpdate(conflict: NonNullable<CapturedUpsert['conflict']>) {
							captured.conflict = conflict;
							return {
								returning() {
									return Promise.resolve([row]);
								}
							};
						}
					};
				}
			};
		}
	};
	return { db: db as unknown as Database, captured };
}

describe('consumeRateLimit', () => {
	const rule: RateLimitRule = { limit: 3, windowSeconds: 900 };
	const now = 1_800_000_000_000;
	const dialect = new PgDialect();

	it('inserts a fresh bucket and allows the request under the limit', async () => {
		const { db, captured } = createFakeDatabase({ count: 1, lastRequest: now });
		const result = await consumeRateLimit(db, 'app:magic-link-email:abc', rule, now);

		expect(result).toEqual({ allowed: true, retryAfterSeconds: 0 });
		expect(typeof captured.values?.id).toBe('string');
		expect(String(captured.values?.id)).toMatch(/^[0-9a-f-]{36}$/);
		expect(captured.values).toMatchObject({
			key: 'app:magic-link-email:abc',
			count: 1,
			lastRequest: now
		});
		expect(captured.conflict?.target).toBe(rateLimit.key);
	});

	it('compiles an atomic conditional increment with the window cutoff', () => {
		const { db, captured } = createFakeDatabase({ count: 2, lastRequest: now });
		return consumeRateLimit(db, 'app:magic-link-email:abc', rule, now).then(() => {
			const cutoff = now - rule.windowSeconds * 1000;
			const countSql = dialect.sqlToQuery(captured.conflict?.set?.count as never);
			const lastRequestSql = dialect.sqlToQuery(captured.conflict?.set?.lastRequest as never);

			expect(countSql.sql).toBe(
				'case when "rate_limit"."last_request" <= $1 then 1 else "rate_limit"."count" + 1 end'
			);
			expect(countSql.params).toEqual([cutoff]);
			expect(lastRequestSql.sql).toBe(
				'case when "rate_limit"."last_request" <= $1 then $2 else "rate_limit"."last_request" end'
			);
			expect(lastRequestSql.params).toEqual([cutoff, now]);
		});
	});

	it('allows a request exactly at the limit and rejects the next one with retryAfter', async () => {
		const allowed = await consumeRateLimit(
			createFakeDatabase({ count: 3, lastRequest: now - 1000 }).db,
			'key',
			rule,
			now
		);
		expect(allowed).toEqual({ allowed: true, retryAfterSeconds: 0 });

		const rejected = await consumeRateLimit(
			createFakeDatabase({ count: 4, lastRequest: now - 1000 }).db,
			'key',
			rule,
			now
		);
		expect(rejected.allowed).toBe(false);
		expect(rejected.retryAfterSeconds).toBe(899);
	});

	it('rounds retryAfter up to at least one second', async () => {
		const almostDone = await consumeRateLimit(
			createFakeDatabase({ count: 4, lastRequest: now - 899_500 }).db,
			'key',
			rule,
			now
		);
		expect(almostDone.allowed).toBe(false);
		expect(almostDone.retryAfterSeconds).toBe(1);

		const atWindowEnd = await consumeRateLimit(
			createFakeDatabase({ count: 4, lastRequest: now - 900_500 }).db,
			'key',
			rule,
			now
		);
		expect(atWindowEnd.allowed).toBe(false);
		expect(atWindowEnd.retryAfterSeconds).toBe(1);
	});
});
