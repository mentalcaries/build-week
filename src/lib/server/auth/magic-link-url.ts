/**
 * Build the confirmation page URL used in sign-in emails. Better Auth's direct
 * verify endpoint consumes the token on GET, so we send users to a landing page
 * first; clicking its button is what consumes the token. This prevents mailbox
 * link scanners from using up a link before the organiser opens it.
 */
export function buildMagicLinkLandingUrl(generatedUrl: string, baseUrl: string): string {
	const generated = new URL(generatedUrl);
	const token = generated.searchParams.get('token');
	if (!token) throw new Error('Better Auth did not include a token in the magic-link URL.');

	const landing = new URL('/admin/verify', baseUrl);
	landing.searchParams.set('token', token);
	return landing.toString();
}
