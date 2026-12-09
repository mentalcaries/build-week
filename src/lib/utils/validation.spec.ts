import { describe, expect, it } from 'vitest';
import { isGitHubUrl, isValidHttpUrl } from './validation';

describe('isValidHttpUrl', () => {
	it('accepts http and https URLs', () => {
		expect(isValidHttpUrl('https://example.com/project')).toBe(true);
		expect(isValidHttpUrl('http://localhost:3000')).toBe(true);
	});

	it('rejects malformed and non-web URLs', () => {
		expect(isValidHttpUrl('example.com')).toBe(false);
		expect(isValidHttpUrl('javascript:alert(1)')).toBe(false);
		expect(isValidHttpUrl('ftp://example.com')).toBe(false);
		expect(isValidHttpUrl('')).toBe(false);
	});
});

describe('isGitHubUrl', () => {
	it('accepts github.com repository URLs', () => {
		expect(isGitHubUrl('https://github.com/team/project')).toBe(true);
		expect(isGitHubUrl('https://www.github.com/team/project')).toBe(true);
	});

	it('rejects lookalike domains and non-web URLs', () => {
		expect(isGitHubUrl('https://github.com.evil.example/team/project')).toBe(false);
		expect(isGitHubUrl('https://gitlab.com/team/project')).toBe(false);
		expect(isGitHubUrl('not-a-url')).toBe(false);
	});
});
