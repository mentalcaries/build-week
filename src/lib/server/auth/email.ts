import { Resend } from 'resend';
import type { ServerEnv } from '../env-schema.js';

export const MAGIC_LINK_EXPIRY_MINUTES = 15;

export interface MagicLinkEmailInput {
	to: string;
	/** Confirmation page on our own origin; it keeps the token out of direct GET requests. */
	url: string;
}

export type MagicLinkSender = (input: MagicLinkEmailInput) => Promise<void>;

export function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

export function renderMagicLinkEmail(url: string): {
	subject: string;
	html: string;
	text: string;
} {
	const subject = 'Your Build Week sign-in link';
	const text = [
		'Sign in to Build Week',
		'',
		'Open this link to continue to the organiser console:',
		url,
		'',
		`This link is single-use and expires in ${MAGIC_LINK_EXPIRY_MINUTES} minutes.`,
		'If you did not request it, you can ignore this email.'
	].join('\n');

	const safeUrl = escapeHtml(url);
	const html = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>${subject}</title>
	</head>
	<body style="margin:0;padding:0;background:#111310;color:#f0f2eb;font-family:'IBM Plex Mono',ui-monospace,monospace;">
		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#111310;padding:32px 16px;">
			<tr>
				<td align="center">
					<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border:1px solid #3e4638;background:#181b16;">
						<tr>
							<td style="padding:20px 24px;border-bottom:1px solid #3e4638;font-size:14px;letter-spacing:0.08em;color:#78e6c7;">
								&gt;_ BUILD WEEK / ORGANISER ACCESS
							</td>
						</tr>
						<tr>
							<td style="padding:28px 24px;">
								<h1 style="margin:0 0 16px;font-family:'Chakra Petch',ui-sans-serif,sans-serif;font-size:30px;line-height:1.1;color:#f0f2eb;">
									Sign in to Build Week
								</h1>
								<p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:#aab3a5;">
									Use the button below to continue to the organiser console. No password is needed.
								</p>
								<table role="presentation" cellpadding="0" cellspacing="0">
									<tr>
										<td style="background:#78e6c7;">
											<a href="${safeUrl}" style="display:inline-block;padding:13px 22px;color:#0c1813;font-weight:700;text-decoration:none;">
												Sign in to Build Week
											</a>
										</td>
									</tr>
								</table>
								<p style="margin:24px 0 0;font-size:13px;line-height:1.7;color:#aab3a5;">
									This link is single-use and expires in ${MAGIC_LINK_EXPIRY_MINUTES} minutes. If you did not request it, you can ignore this email.
								</p>
								<p style="margin:16px 0 0;font-size:12px;line-height:1.7;color:#aab3a5;word-break:break-all;">
									If the button does not work, paste this address into your browser:<br />
									<a href="${safeUrl}" style="color:#78e6c7;">${safeUrl}</a>
								</p>
							</td>
						</tr>
					</table>
				</td>
			</tr>
		</table>
	</body>
</html>`;

	return { subject, html, text };
}

/**
 * Resend-backed delivery for authentication emails. Throws on provider errors
 * without including the sign-in URL or token in the error message.
 */
export function createResendMagicLinkSender(
	env: Pick<ServerEnv, 'RESEND_API_KEY' | 'EMAIL_FROM'>
): MagicLinkSender {
	const resend = new Resend(env.RESEND_API_KEY);

	return async ({ to, url }) => {
		const message = renderMagicLinkEmail(url);
		const { error } = await resend.emails.send({
			from: env.EMAIL_FROM,
			to,
			subject: message.subject,
			html: message.html,
			text: message.text
		});

		if (error) {
			throw new Error(`Resend rejected the sign-in email: ${error.name}`);
		}
	};
}
