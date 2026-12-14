import type {
	Certificate,
	CertificateAwardKind,
	CombinedFeedback,
	CombinedFeedbackItem,
	ProjectType,
	ResultAccessLink,
	ResultAward,
	ResultParticipant,
	ReviewFeedback
} from '#lib/types.js';
import { PROJECT_CAPS } from '#lib/judging/rubric.js';

export function normalizedScore(averageScore: number, projectType: ProjectType): number {
	const cap = PROJECT_CAPS[projectType];
	return Math.round((averageScore / cap) * 10000) / 100;
}

/**
 * Sort highest score first and apply standard competition ranking, so equal
 * scores share a rank and the next distinct score skips the tied positions.
 */
export function rankEntries<T extends { normalizedScore: number }>(
	entries: T[]
): (T & { rank: number })[] {
	const sorted = [...entries].sort((a, b) => b.normalizedScore - a.normalizedScore);
	let previous: number | null = null;
	let previousRank = 0;
	return sorted.map((entry, index) => {
		const rank = previous !== null && entry.normalizedScore === previous ? previousRank : index + 1;
		previous = entry.normalizedScore;
		previousRank = rank;
		return { ...entry, rank };
	});
}

function normalizeWording(text: string): string {
	return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function combineSection(values: string[]): CombinedFeedbackItem[] {
	const combined = new Map<string, CombinedFeedbackItem>();
	for (const value of values) {
		const key = normalizeWording(value);
		if (!key) continue;
		const existing = combined.get(key);
		if (existing) {
			existing.mentions += 1;
		} else {
			combined.set(key, { text: value.trim().replace(/\s+/g, ' '), mentions: 1 });
		}
	}
	return [...combined.values()]
		.sort((a, b) => b.mentions - a.mentions || a.text.localeCompare(b.text, 'en'))
		.slice(0, 4);
}

/**
 * Combine written feedback deterministically. Exact wording is de-duplicated
 * after trimming and collapsing whitespace, then ordered by mention count.
 */
export function combineFeedback(reviews: ReviewFeedback[]): CombinedFeedback {
	return {
		strengths: combineSection(reviews.map((review) => review.strengths)),
		improvements: combineSection(reviews.map((review) => review.improvements)),
		overall: combineSection(reviews.map((review) => review.overall))
	};
}

/** Award precedence for one person: combined, first, audience, participation. */
export function participantAward(awards: ResultAward[]): ResultParticipant['award'] {
	const first = awards.some((award) => award.kind === 'first-place');
	const audience = awards.some((award) => award.kind === 'audience-choice');
	if (first && audience) return 'first-place+audience-choice';
	if (first) return 'first-place';
	if (audience) return 'audience-choice';
	return 'participation';
}

export function certificatePrefix(awardKind: CertificateAwardKind): string {
	if (awardKind === 'audience-choice') return 'BW27-AUD-';
	if (awardKind === 'participation') return 'BW27-PAR-';
	return 'BW27-1ST-';
}

export function certificateAwardLabel(awardKind: CertificateAwardKind, joint = false): string {
	if (awardKind === 'first-place+audience-choice') {
		return joint ? 'Joint first place + Audience choice' : 'First place + Audience choice';
	}
	if (awardKind === 'first-place') return joint ? 'Joint first place' : 'First place';
	if (awardKind === 'audience-choice') return 'Audience choice';
	return 'Participation';
}

export interface CertificateCopy {
	kicker: string;
	awardLabel: string;
	posterNote: string;
	outlined: boolean;
}

export function certificateCopy(awardKind: CertificateAwardKind, joint = false): CertificateCopy {
	if (awardKind === 'participation') {
		return {
			kicker: 'Certificate of participation',
			awardLabel: 'Participation',
			posterNote: 'one week / one team / one build',
			outlined: true
		};
	}
	if (awardKind === 'audience-choice') {
		return {
			kicker: 'Audience Choice award',
			awardLabel: 'Audience choice',
			posterNote: 'chosen by the audience',
			outlined: false
		};
	}
	if (awardKind === 'first-place+audience-choice') {
		return {
			kicker: 'Certificate of recognition',
			awardLabel: joint ? 'Joint first place + Audience choice' : 'First place + Audience choice',
			posterNote: joint ? 'joint first / audience choice' : 'first place / audience choice',
			outlined: false
		};
	}
	return {
		kicker: 'Certificate of recognition',
		awardLabel: joint ? 'Joint first place' : 'First place',
		posterNote: 'one week / one team / one build',
		outlined: false
	};
}

function randomHex6(): string {
	if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
		const bytes = new Uint8Array(3);
		crypto.getRandomValues(bytes);
		return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
	}
	return Math.floor(Math.random() * 0xffffff)
		.toString(16)
		.padStart(6, '0');
}

export function createCertificateReference(
	awardKind: CertificateAwardKind,
	hex = randomHex6()
): string {
	return `${certificatePrefix(awardKind)}${hex
		.toUpperCase()
		.replace(/[^0-9A-F]/g, '')
		.slice(0, 6)
		.padEnd(6, '0')}`;
}

export function isCertificateEligible(participant: ResultParticipant): boolean {
	return participant.award !== 'none';
}

export function formatCertificateDate(value: string): string {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return '—';
	return new Intl.DateTimeFormat('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	}).format(date);
}

export function certificateFileName(certificate: Certificate): string {
	const slug = (value: string) =>
		value
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');
	const award = certificate.awardKind.replace(/\+/g, '-');
	const team = slug(certificate.teamName).slice(0, 40);
	const project = slug(certificate.projectName).slice(0, 32);
	return ['build-week-2027', award, team, project, certificate.reference]
		.filter(Boolean)
		.join('_')
		.concat('.png');
}

export function excerpt(text: string, maxLength = 220): string {
	const normalized = text.trim().replace(/\s+/g, ' ');
	if (normalized.length <= maxLength) return normalized;
	const clipped = normalized.slice(0, maxLength);
	const lastSpace = clipped.lastIndexOf(' ');
	return `${(lastSpace > maxLength * 0.6 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

export type ResultLinkState = 'ok' | 'expired' | 'revoked';

export function resultLinkState(link: ResultAccessLink, at = Date.now()): ResultLinkState {
	if (link.revokedAt) return 'revoked';
	if (new Date(link.expiresAt).getTime() <= at) return 'expired';
	return 'ok';
}
