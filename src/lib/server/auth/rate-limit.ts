import { sql } from 'drizzle-orm';
import type { Database } from '../db/client.js';
import { rateLimit } from '../db/schema/index.js';

export interface RateLimitRule {
	/** Maximum number of accepted requests in one window. */
	limit: number;
	/** Window length in seconds, starting from the first request. */
	windowSeconds: number;
}

export interface RateLimitResult {
	allowed: boolean;
	/** Seconds until the window resets; 0 when the request is allowed. */
	retryAfterSeconds: number;
}

export const MAGIC_LINK_EMAIL_RATE_LIMIT: RateLimitRule = { limit: 3, windowSeconds: 15 * 60 };
export const MAGIC_LINK_IP_RATE_LIMIT: RateLimitRule = { limit: 10, windowSeconds: 15 * 60 };

/**
 * Derive a non-reversible bucket key so email addresses and IP addresses are
 * never stored in the rate-limit table.
 */
export async function createRateLimitKey(
	secret: string,
	scope: 'magic-link-email' | 'magic-link-ip' | 'registration-ip',
	value: string
): Promise<string> {
	const encoder = new TextEncoder();
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(secret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`${scope}:${value}`));
	const digest = Array.from(new Uint8Array(signature), (byte) =>
		byte.toString(16).padStart(2, '0')
	).join('');
	return `app:${scope}:${digest}`;
}

/**
 * Atomically consume one request from a rolling fixed-window bucket. Safe when
 * multiple Worker isolates receive requests at the same time.
 */
export async function consumeRateLimit(
	db: Database,
	key: string,
	rule: RateLimitRule,
	now = Date.now()
): Promise<RateLimitResult> {
	const cutoff = now - rule.windowSeconds * 1000;

	const [row] = await db
		.insert(rateLimit)
		.values({ id: crypto.randomUUID(), key, count: 1, lastRequest: now })
		.onConflictDoUpdate({
			target: rateLimit.key,
			set: {
				count: sql<number>`case when ${rateLimit.lastRequest} <= ${cutoff} then 1 else ${rateLimit.count} + 1 end`,
				lastRequest: sql<number>`case when ${rateLimit.lastRequest} <= ${cutoff} then ${now} else ${rateLimit.lastRequest} end`
			}
		})
		.returning({ count: rateLimit.count, lastRequest: rateLimit.lastRequest });

	const allowed = row.count <= rule.limit;
	const retryAfterSeconds = allowed
		? 0
		: Math.max(1, Math.ceil((row.lastRequest + rule.windowSeconds * 1000 - now) / 1000));

	return { allowed, retryAfterSeconds };
}
