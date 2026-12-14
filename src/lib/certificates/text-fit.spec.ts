import { describe, expect, it } from 'vitest';
import {
	fitText,
	memberStartSize,
	projectStartSize,
	splitWord,
	teamStartSize,
	wrapText
} from './text-fit.js';

/** Fake measure: every character is half the font size wide. */
function measure(text: string, font: string): number {
	const size = Number(font.match(/(\d+)px/)?.[1] ?? 10);
	return text.length * size * 0.5;
}

describe('certificate text fitting', () => {
	it('wraps words without dropping any of them', () => {
		const lines = wrapText('alpha beta gamma delta', '400 10px test', 55, measure);
		expect(lines).toEqual(['alpha beta', 'gamma delta']);
		expect(lines.join(' ')).toBe('alpha beta gamma delta');
	});

	it('splits a word that is wider than the line', () => {
		expect(splitWord('abcdefghij', 25, '400 10px test', measure)).toEqual(['abcde', 'fghij']);
		const lines = wrapText('abcdefghij', '400 10px test', 25, measure);
		expect(lines).toEqual(['abcde', 'fghij']);
	});

	it('preserves every character in an 80-character project name', () => {
		const name =
			'An extremely long project name that should still appear in full on the certificate';
		const lines = wrapText(name, '600 46px test', 1020, measure);
		expect(lines.join('').replace(/\s+/g, '')).toBe(name.replace(/\s+/g, ''));
	});

	it('reduces the font size until the wrapped block fits its height', () => {
		const result = fitText({
			text: 'An extremely long project name that should still appear in full',
			family: 'test',
			weight: 600,
			startSize: 46,
			minSize: 16,
			maxWidth: 1020,
			maxHeight: 79,
			lineHeight: 1.12,
			measure
		});
		expect(result.lines.length * result.fontSize * 1.12).toBeLessThanOrEqual(79);
		expect(result.lines.join('').replace(/\s+/g, '')).toBe(
			'An extremely long project name that should still appear in full'.replace(/\s+/g, '')
		);
	});

	it('uses the same size tiers as the preview', () => {
		expect(teamStartSize(12)).toBe(96);
		expect(teamStartSize(24)).toBe(80);
		expect(teamStartSize(40)).toBe(64);
		expect(teamStartSize(90)).toBe(40);
		expect(projectStartSize(20)).toBe(46);
		expect(projectStartSize(48)).toBe(38);
		expect(projectStartSize(80)).toBe(30);
		expect(memberStartSize(18)).toBe(26);
		expect(memberStartSize(30)).toBe(20);
	});
});
