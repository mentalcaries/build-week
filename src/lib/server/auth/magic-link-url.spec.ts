import { describe, expect, it } from 'vitest';
import { buildMagicLinkLandingUrl } from './magic-link-url.js';

describe('buildMagicLinkLandingUrl', () => {
	it('moves the token to the confirmation page on our origin', () => {
		const generated =
			'https://buildweek.example.org/api/auth/magic-link/verify?token=AbC_123-xyz&callbackURL=%2Fadmin&errorCallbackURL=%2Fadmin%2Flogin%3Ferror%3Dlink';
		const landing = buildMagicLinkLandingUrl(generated, 'https://buildweek.example.org');

		expect(landing).toBe('https://buildweek.example.org/admin/verify?token=AbC_123-xyz');
	});

	it('uses the configured base URL instead of the generated URL origin', () => {
		const generated =
			'http://localhost:4000/api/auth/magic-link/verify?token=token-value&callbackURL=%2Fadmin';
		const landing = buildMagicLinkLandingUrl(generated, 'https://buildweek.example.org/');

		expect(landing).toBe('https://buildweek.example.org/admin/verify?token=token-value');
	});

	it('throws when Better Auth omitted the token', () => {
		expect(() =>
			buildMagicLinkLandingUrl(
				'https://buildweek.example.org/api/auth/magic-link/verify?callbackURL=%2Fadmin',
				'https://buildweek.example.org'
			)
		).toThrow('did not include a token');
		expect(() =>
			buildMagicLinkLandingUrl(
				'https://buildweek.example.org/api/auth/magic-link/verify?token=',
				'https://buildweek.example.org'
			)
		).toThrow('did not include a token');
	});
});
