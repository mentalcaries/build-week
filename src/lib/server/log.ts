/**
 * Produce a short, log-safe description of an error. Strips connection
 * strings, Resend-style API keys, and common token/secret query parameters so
 * operational logs never capture credentials.
 */
export function safeErrorMessage(cause: unknown): string {
	if (!(cause instanceof Error)) return 'unknown error';

	return cause.message
		.replace(/postgres(?:ql)?:\/\/\S+/gi, '[redacted-url]')
		.replace(/\bre_[A-Za-z0-9_-]{8,}\b/g, '[redacted-key]')
		.replace(/\b(token|secret|password|authorization)=([^&\s]+)/gi, '$1=[redacted]');
}
