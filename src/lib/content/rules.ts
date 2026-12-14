import { marked } from 'marked';
import rulesMarkdown from '../../../docs/competition-rules.md?raw';

export interface RulesTocItem {
	id: string;
	title: string;
	level: 2 | 3;
}

export interface RulesDocument {
	version: string;
	updatedAt: string;
	effectiveFrom: string;
	title: string;
	html: string;
	toc: RulesTocItem[];
}

const RULES_META = {
	version: '1.0',
	updatedAt: '2026-12-09',
	effectiveFrom: '2026-12-09'
};

function slugify(value: string): string {
	return value
		.toLowerCase()
		.replace(/&[a-z]+;/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function decodeText(value: string): string {
	return value
		.replace(/<[^>]*>/g, '')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'");
}

function buildDocument(markdown: string, meta = RULES_META): RulesDocument {
	const toc: RulesTocItem[] = [];
	const usedIds = new Map<string, number>();
	const documentBody = markdown.replace(/^#\s+.+\r?\n/, '');
	const parsed = marked.parse(documentBody, { async: false });
	if (typeof parsed !== 'string') throw new Error('Rules Markdown must parse synchronously.');
	let body = parsed;

	body = body.replace(/<h([23])>(.*?)<\/h\1>/g, (full: string, level: string, content: string) => {
		const title = decodeText(content);
		const base = slugify(title) || 'section';
		const count = usedIds.get(base) ?? 0;
		usedIds.set(base, count + 1);
		const id = count === 0 ? base : `${base}-${count + 1}`;
		toc.push({ id, title, level: Number(level) as 2 | 3 });
		return full.replace(`<h${level}>`, `<h${level} id="${id}">`);
	});

	body = body
		.replace(/<table>/g, '<div class="rules-table-scroll"><table>')
		.replace(/<\/table>/g, '</table></div>');

	return {
		...meta,
		title: 'Competition rules',
		html: body,
		toc
	};
}

export const currentRules = buildDocument(rulesMarkdown);

export function getRulesVersion(version: string): RulesDocument | null {
	return version === currentRules.version ? currentRules : null;
}
