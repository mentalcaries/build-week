export function isValidHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

export function isGitHubUrl(value: string): boolean {
	if (!isValidHttpUrl(value)) return false;
	const url = new URL(value);
	return url.hostname === 'github.com' || url.hostname === 'www.github.com';
}
