import { describe, expect, it } from 'vitest';
import { characterAt, sliceTokens, tokenLength, typingDelay } from './code-typing.js';

const tokens = [
	{ text: '  const ', tone: 'keyword' as const },
	{ text: 'team', tone: 'plain' as const },
	{ text: ' = ', tone: 'punct' as const },
	{ text: 'match()', tone: 'function' as const }
];

describe('code typing helpers', () => {
	it('counts characters across tokens', () => {
		expect(tokenLength(tokens)).toBe(22);
		expect(tokenLength([])).toBe(0);
	});

	it('slices a typed prefix across token boundaries', () => {
		expect(sliceTokens(tokens, 0)).toEqual([]);
		expect(sliceTokens(tokens, 8)).toEqual([{ text: '  const ', tone: 'keyword' }]);
		expect(sliceTokens(tokens, 12)).toEqual([
			{ text: '  const ', tone: 'keyword' },
			{ text: 'team', tone: 'plain' }
		]);
		expect(sliceTokens(tokens, 100)).toEqual(tokens);
	});

	it('finds the next character at a flat index', () => {
		expect(characterAt(tokens, 0)).toBe(' ');
		expect(characterAt(tokens, 8)).toBe('t');
		expect(characterAt(tokens, 21)).toBe(')');
		expect(characterAt(tokens, 99)).toBe('');
	});

	it('pauses longer at spaces and punctuation', () => {
		expect(typingDelay('a')).toBe(22);
		expect(typingDelay(' ')).toBeGreaterThan(typingDelay('a'));
		expect(typingDelay('{')).toBeGreaterThan(typingDelay('a'));
		expect(typingDelay("'")).toBeGreaterThan(typingDelay('a'));
	});
});
