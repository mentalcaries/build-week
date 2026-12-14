export type CodeTone = 'plain' | 'keyword' | 'function' | 'string' | 'comment' | 'punct';

export interface CodeToken {
	text: string;
	tone?: CodeTone;
}

export function tokenLength(tokens: CodeToken[]): number {
	return tokens.reduce((total, token) => total + token.text.length, 0);
}

export function sliceTokens(tokens: CodeToken[], count: number): CodeToken[] {
	const result: CodeToken[] = [];
	let remaining = count;

	for (const token of tokens) {
		if (remaining <= 0) break;
		const text = token.text.slice(0, remaining);
		if (text) result.push({ text, tone: token.tone });
		remaining -= token.text.length;
	}

	return result;
}

export function characterAt(tokens: CodeToken[], index: number): string {
	let remaining = index;

	for (const token of tokens) {
		if (remaining < token.text.length) return token.text[remaining] ?? '';
		remaining -= token.text.length;
	}

	return '';
}

export function typingDelay(char: string): number {
	if (char === ' ') return 34;
	if ('{}()<>;,:=|&'.includes(char)) return 42;
	if (char === "'" || char === '"') return 38;
	return 22;
}
