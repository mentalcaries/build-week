export type MeasureText = (text: string, font: string) => number;

export interface FittedText {
	fontSize: number;
	lines: string[];
}

/**
 * Split one unbroken word into chunks that each fit inside `maxWidth`.
 * No characters are discarded.
 */
export function splitWord(
	word: string,
	maxWidth: number,
	font: string,
	measure: MeasureText
): string[] {
	const chunks: string[] = [];
	let chunk = '';

	for (const character of word) {
		const candidate = chunk + character;
		if (chunk && measure(candidate, font) > maxWidth) {
			chunks.push(chunk);
			chunk = character;
		} else {
			chunk = candidate;
		}
	}

	if (chunk) chunks.push(chunk);
	return chunks;
}

/**
 * Wrap text into lines that each fit inside `maxWidth`. Long words are split so
 * every character survives, and words are never silently dropped.
 */
export function wrapText(
	text: string,
	font: string,
	maxWidth: number,
	measure: MeasureText
): string[] {
	const words = text.trim().split(/\s+/).filter(Boolean);
	if (!words.length) return [text];

	const lines: string[] = [];
	let line = '';

	const flush = () => {
		if (line) {
			lines.push(line);
			line = '';
		}
	};

	for (const word of words) {
		const candidate = line ? `${line} ${word}` : word;
		if (measure(candidate, font) <= maxWidth) {
			line = candidate;
			continue;
		}

		flush();

		if (measure(word, font) <= maxWidth) {
			line = word;
			continue;
		}

		const chunks = splitWord(word, maxWidth, font, measure);
		for (let index = 0; index < chunks.length - 1; index += 1) {
			lines.push(chunks[index] ?? '');
		}
		line = chunks[chunks.length - 1] ?? '';
	}

	flush();
	return lines.length ? lines : [text];
}

/**
 * Find the largest font size at which the wrapped text still fits the box.
 * Returns the minimum size if nothing fits, so the caller can still render all
 * of the text rather than truncating it.
 */
export function fitText(input: {
	text: string;
	family: string;
	weight: number;
	startSize: number;
	minSize: number;
	maxWidth: number;
	maxHeight: number;
	lineHeight: number;
	measure: MeasureText;
}): FittedText {
	const { text, family, weight, startSize, minSize, maxWidth, maxHeight, lineHeight, measure } =
		input;

	for (let size = Math.floor(startSize); size > minSize; size -= 2) {
		const font = `${weight} ${size}px ${family}`;
		const lines = wrapText(text, font, maxWidth, measure);
		if (lines.length * size * lineHeight <= maxHeight) {
			return { fontSize: size, lines };
		}
	}

	const font = `${weight} ${minSize}px ${family}`;
	return {
		fontSize: minSize,
		lines: wrapText(text, font, maxWidth, measure)
	};
}

export function teamStartSize(length: number): number {
	if (length > 80) return 40;
	if (length > 32) return 64;
	if (length > 18) return 80;
	return 96;
}

export function projectStartSize(length: number): number {
	if (length > 64) return 30;
	if (length > 40) return 38;
	return 46;
}

export function memberStartSize(length: number): number {
	return length > 24 ? 20 : 26;
}
