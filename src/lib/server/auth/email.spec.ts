import { describe, expect, it } from 'vitest';
import { escapeHtml, MAGIC_LINK_EXPIRY_MINUTES, renderMagicLinkEmail } from './email.js';

describe('escapeHtml', () => {
	it('escapes HTML metacharacters and quotes', () => {
		expect(escapeHtml(`<a href="x" title='y'>&`)).toBe(
			'&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;'
		);
	});

	it('leaves plain text unchanged', () => {
		expect(escapeHtml('https://buildweek.example.org/admin/verify?token=abc')).toBe(
			'https://buildweek.example.org/admin/verify?token=abc'
		);
	});
});

describe('renderMagicLinkEmail', () => {
	const url = 'https://buildweek.example.org/admin/verify?token=abc123&callback=/admin';

	it('renders subject, text, and HTML with the landing URL and expiry', () => {
		const message = renderMagicLinkEmail(url);

		expect(message.subject).toBe('Your Build Week sign-in link');
		expect(message.text).toContain(url);
		expect(message.text).toContain(`expires in ${MAGIC_LINK_EXPIRY_MINUTES} minutes`);
		expect(message.text).toContain('single-use');
		expect(message.html).toContain(
			'href="https://buildweek.example.org/admin/verify?token=abc123&amp;callback=/admin"'
		);
		expect(message.html).toContain(`expires in ${MAGIC_LINK_EXPIRY_MINUTES} minutes`);
	});

	it('escapes hostile URL characters in HTML attributes and body', () => {
		const hostile = `https://evil.test/verify?x="><script>alert('x')</script>`;
		const message = renderMagicLinkEmail(hostile);

		expect(message.html).not.toContain('<script>alert');
		expect(message.html).not.toContain('"><script>');
		expect(message.html).toContain('&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;');
		expect(message.html).toContain('href="https://evil.test/verify?x=&quot;&gt;&lt;script&gt;');
		// Plain-text fallback keeps the raw URL readable.
		expect(message.text).toContain(hostile);
	});
});
