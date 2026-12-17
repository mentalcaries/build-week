import { describe, expect, it } from 'vitest';
import { safeErrorMessage } from './log.js';

describe('safeErrorMessage', () => {
	it('redacts database URLs, Resend keys, and token parameters', () => {
		const message = safeErrorMessage(
			new Error(
				'connect failed postgresql://user:supersecret@db.example.org/neondb?sslmode=require key re_AbCdEfGhIjKlMnOp token=raw-token-value'
			)
		);

		expect(message).toContain('[redacted-url]');
		expect(message).toContain('[redacted-key]');
		expect(message).toContain('token=[redacted]');
		expect(message).not.toContain('supersecret');
		expect(message).not.toContain('raw-token-value');
		expect(message).not.toContain('re_AbCdEfGhIjKlMnOp');
	});

	it('handles non-error values', () => {
		expect(safeErrorMessage('boom')).toBe('unknown error');
		expect(safeErrorMessage(null)).toBe('unknown error');
	});
});
