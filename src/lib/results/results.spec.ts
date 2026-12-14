import { describe, expect, it } from 'vitest';
import type { Certificate, ResultAccessLink, ResultAward } from '#lib/types.js';
import {
	certificateAwardLabel,
	certificateCopy,
	certificateFileName,
	combineFeedback,
	createCertificateReference,
	excerpt,
	isCertificateEligible,
	normalizedScore,
	participantAward,
	rankEntries,
	resultLinkState
} from './results.js';

describe('results helpers', () => {
	it('normalises averages against the project-type cap and rounds to two decimals', () => {
		expect(normalizedScore(88, 'frontend-only')).toBe(80);
		expect(normalizedScore(90, 'full-stack')).toBe(75);
		expect(normalizedScore(98, 'full-stack')).toBe(81.67);
	});

	it('shares rank one for joint first place and skips the next rank', () => {
		const ranked = rankEntries([
			{ teamId: 'a', normalizedScore: 70 },
			{ teamId: 'b', normalizedScore: 82.5 },
			{ teamId: 'c', normalizedScore: 82.5 },
			{ teamId: 'd', normalizedScore: 60.25 }
		]);

		expect(ranked.map((entry) => entry.teamId)).toEqual(['b', 'c', 'a', 'd']);
		expect(ranked.map((entry) => entry.rank)).toEqual([1, 1, 3, 4]);
	});

	it('de-duplicates exact normalised wording and counts mentions', () => {
		const summary = combineFeedback([
			{
				strengths: 'Clear problem framing.',
				improvements: 'Add automated tests.',
				overall: 'Strong work.'
			},
			{
				strengths: '  clear   problem   framing. ',
				improvements: '',
				overall: 'Strong work.'
			},
			{
				strengths: 'Clear problem framing.',
				improvements: 'Add automated tests.',
				overall: 'A complete submission.'
			}
		]);

		expect(summary.strengths).toEqual([{ text: 'Clear problem framing.', mentions: 3 }]);
		expect(summary.improvements).toEqual([{ text: 'Add automated tests.', mentions: 2 }]);
		expect(summary.overall.map((item) => [item.text, item.mentions])).toEqual([
			['Strong work.', 2],
			['A complete submission.', 1]
		]);
	});

	it('caps each feedback section at four items ordered by mentions', () => {
		const reviews = ['One.', 'Two.', 'Three.', 'Four.', 'Five.', 'One.', 'Two.', 'Two.'].map(
			(strengths) => ({ strengths, improvements: '', overall: '' })
		);
		const summary = combineFeedback(reviews);

		expect(summary.strengths).toHaveLength(4);
		expect(summary.strengths[0]).toEqual({ text: 'Two.', mentions: 3 });
	});

	it('applies certificate award precedence', () => {
		const award = (kind: ResultAward['kind']): ResultAward => ({
			kind,
			label: kind,
			source: kind === 'first-place' ? 'ranking' : 'manual',
			teamId: 'team-a',
			teamName: 'Team A',
			submissionId: 'submission-a',
			joint: false,
			publicConsent: false
		});

		expect(participantAward([award('first-place'), award('audience-choice')])).toBe(
			'first-place+audience-choice'
		);
		expect(participantAward([award('first-place')])).toBe('first-place');
		expect(participantAward([award('audience-choice')])).toBe('audience-choice');
		expect(participantAward([])).toBe('participation');
	});

	it('builds prefixed certificate references and filenames', () => {
		expect(createCertificateReference('first-place', '7f3a2c')).toBe('BW27-1ST-7F3A2C');
		expect(createCertificateReference('audience-choice', 'abc123')).toBe('BW27-AUD-ABC123');
		expect(createCertificateReference('participation', 'a1b2c3')).toBe('BW27-PAR-A1B2C3');
		expect(createCertificateReference('first-place+audience-choice', '00ff00')).toBe(
			'BW27-1ST-00FF00'
		);

		const certificate: Certificate = {
			id: 'cert-1',
			reference: 'BW27-1ST-7F3A2C',
			awardKind: 'first-place',
			awardLabel: 'First place',
			joint: false,
			teamId: 'team-a',
			teamName: 'Byte Me',
			projectName: 'Issue Tracker',
			members: ['Maya Okonkwo'],
			eventName: 'Build Week',
			eventDates: '11 Jan 2027 – 18 Jan 2027',
			issuedAt: '2026-12-10T10:00:00.000Z',
			status: 'issued'
		};
		expect(certificateFileName(certificate)).toBe(
			'build-week-2027_first-place_byte-me_issue-tracker_BW27-1ST-7F3A2C.png'
		);
	});

	it('labels joint first place certificates correctly', () => {
		expect(certificateAwardLabel('first-place')).toBe('First place');
		expect(certificateAwardLabel('first-place', true)).toBe('Joint first place');
		expect(certificateAwardLabel('first-place+audience-choice', true)).toBe(
			'Joint first place + Audience choice'
		);
	});

	it('maps certificate kicker, award, note, and tag style by state', () => {
		expect(certificateCopy('first-place')).toMatchObject({
			kicker: 'Certificate of recognition',
			awardLabel: 'First place',
			posterNote: 'one week / one team / one build',
			outlined: false
		});
		expect(certificateCopy('first-place', true).awardLabel).toBe('Joint first place');
		expect(certificateCopy('audience-choice')).toMatchObject({
			kicker: 'Audience Choice award',
			awardLabel: 'Audience choice',
			posterNote: 'chosen by the audience',
			outlined: false
		});
		expect(certificateCopy('first-place+audience-choice')).toMatchObject({
			awardLabel: 'First place + Audience choice',
			posterNote: 'first place / audience choice',
			outlined: false
		});
		expect(certificateCopy('participation')).toMatchObject({
			kicker: 'Certificate of participation',
			awardLabel: 'Participation',
			posterNote: 'one week / one team / one build',
			outlined: true
		});
	});

	it('creates a bounded public excerpt', () => {
		expect(excerpt('Short project summary.')).toBe('Short project summary.');
		const long = `${'word '.repeat(80)}end`;
		expect(excerpt(long, 40).length).toBeLessThanOrEqual(41);
		expect(excerpt(long, 40).endsWith('…')).toBe(true);
	});

	it('treats every participant with an award as certificate eligible', () => {
		expect(
			isCertificateEligible({
				registrantId: 'reg-1',
				name: 'Maya Okonkwo',
				teamId: 'team-a',
				teamName: 'Byte Me',
				award: 'participation'
			})
		).toBe(true);
		expect(
			isCertificateEligible({
				registrantId: 'reg-2',
				name: 'No Award',
				teamId: 'team-a',
				teamName: 'Byte Me',
				award: 'none'
			})
		).toBe(false);
	});

	it('reports result-link expiry and revocation', () => {
		const link: ResultAccessLink = {
			id: 'link-1',
			token: 'res_hs-byte-me',
			teamId: 'team-a',
			releaseId: 'release-1',
			createdAt: '2026-12-10T10:00:00.000Z',
			expiresAt: '2027-03-10T10:00:00.000Z',
			revokedAt: null
		};

		expect(resultLinkState(link, new Date('2027-01-01T00:00:00.000Z').getTime())).toBe('ok');
		expect(resultLinkState(link, new Date('2027-03-10T10:00:00.000Z').getTime())).toBe('expired');
		expect(
			resultLinkState(
				{ ...link, revokedAt: '2026-12-11T10:00:00.000Z' },
				new Date('2026-12-12T10:00:00.000Z').getTime()
			)
		).toBe('revoked');
	});
});
