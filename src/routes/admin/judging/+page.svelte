<script lang="ts">
	import {
		ArrowRight,
		Award,
		Check,
		CircleDashed,
		Clock3,
		Copy,
		Download,
		Gavel,
		Mail,
		Plus,
		Printer,
		UserRoundX
	} from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import Certificate from '#lib/components/certificates/Certificate.svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { downloadCertificatePdf, downloadCertificatePng } from '#lib/certificates/render.js';
	import { RUBRIC, scoreBreakdown } from '#lib/judging/rubric.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { Certificate as CertificateRecord, Judge, ResultAccessLink } from '#lib/types.js';
	import { formatEventDate, formatSubmittedAt } from '#lib/utils/format.js';

	let inviteOpen = $state(false);
	let inviteName = $state('');
	let inviteEmail = $state('');
	let inviteErrors = $state<Record<string, string>>({});
	let feedback = $state('');
	let feedbackTone = $state<'success' | 'danger' | 'warning'>('success');
	let revokeJudgeId = $state<string | null>(null);
	let releaseOpen = $state(false);
	let completeOpen = $state(false);

	const activeJudges = $derived(buildWeek.judges.filter((judge) => judge.status === 'active'));
	const requiredReviews = $derived(activeJudges.length * buildWeek.submissions.length);
	const submittedReviews = $derived(
		activeJudges.reduce(
			(sum, judge) =>
				sum +
				buildWeek.submissions.filter((submission) =>
					buildWeek.reviews.some(
						(review) =>
							review.judgeId === judge.id &&
							review.submissionId === submission.id &&
							review.status === 'submitted'
					)
				).length,
			0
		)
	);
	const missingReviews = $derived(requiredReviews - submittedReviews);
	const teamReadiness = $derived(
		buildWeek.submissions.map((submission) => {
			const team = buildWeek.teams.find((entry) => entry.id === submission.teamId);
			const submitted = activeJudges.filter((judge) =>
				buildWeek.reviews.some(
					(review) =>
						review.judgeId === judge.id &&
						review.submissionId === submission.id &&
						review.status === 'submitted'
				)
			).length;
			return {
				teamName: team?.name ?? 'Unknown team',
				projectName: submission.projectName,
				submitted,
				total: activeJudges.length,
				ready: activeJudges.length > 0 && submitted === activeJudges.length
			};
		})
	);
	const canRelease = $derived(
		requiredReviews > 0 && missingReviews === 0 && buildWeek.resultRelease === null
	);
	const revokingJudge = $derived(
		buildWeek.judges.find((judge) => judge.id === revokeJudgeId) ?? null
	);

	const releasedResults = $derived(buildWeek.resultRelease);
	const firstPlaceAwards = $derived(
		releasedResults?.awards.filter((award) => award.kind === 'first-place') ?? []
	);
	const audienceAward = $derived(
		releasedResults?.awards.find((award) => award.kind === 'audience-choice') ?? null
	);
	const showcaseTeams = $derived.by(() => {
		const teams = new SvelteMap<string, { teamId: string; teamName: string; consent: boolean }>();
		for (const award of releasedResults?.awards ?? []) {
			if (award.kind !== 'first-place' && award.kind !== 'audience-choice') continue;
			const existing = teams.get(award.teamId);
			if (existing) {
				existing.consent = existing.consent || award.publicConsent;
			} else {
				teams.set(award.teamId, {
					teamId: award.teamId,
					teamName: award.teamName,
					consent: award.publicConsent
				});
			}
		}
		return [...teams.values()];
	});
	const issuedCertificates = $derived(
		buildWeek.certificates.filter((certificate) => certificate.status === 'issued')
	);
	const audienceRecorded = $derived(
		releasedResults?.awards.some((award) => award.kind === 'audience-choice') ?? false
	);
	const resultLinks = $derived(
		(buildWeek.resultAccessLinks ?? []).map((link) => {
			const entry = releasedResults?.entries.find((item) => item.teamId === link.teamId);
			const emailSend = buildWeek.emailSends.find(
				(send) => send.teamId === link.teamId && send.trigger === 'feedback-released'
			);
			return {
				...link,
				teamName:
					buildWeek.teams.find((team) => team.id === link.teamId)?.name ??
					entry?.teamName ??
					'Unknown team',
				projectName: entry?.projectName ?? '',
				emailSentAt: emailSend?.createdAt ?? null
			};
		})
	);
	let previewCertificateId = $state('');
	const previewCertificate = $derived(
		buildWeek.certificates.find((certificate) => certificate.id === previewCertificateId) ??
			issuedCertificates[0] ??
			null
	);
	let printIds = $state<string[]>([]);

	function report(result: { ok: boolean; message?: string }) {
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? (result.ok ? 'Done.' : 'The action failed.');
	}

	function invite(event: SubmitEvent) {
		event.preventDefault();
		inviteErrors = {};
		const result = buildWeek.inviteJudge(inviteName, inviteEmail);
		if (!result.ok) {
			inviteErrors = result.errors ?? {};
			return;
		}
		report(result);
		inviteName = '';
		inviteEmail = '';
		inviteOpen = false;
	}

	async function copyInvite(judge: Judge) {
		const path = resolve('/judge/access/[token]', { token: judge.inviteToken });
		try {
			await navigator.clipboard.writeText(`${location.origin}${path}`);
			feedbackTone = 'success';
			feedback = `Judge invitation link copied for ${judge.name}.`;
		} catch {
			feedbackTone = 'warning';
			feedback = `Invitation path for ${judge.name}: ${path}`;
		}
	}

	function revoke() {
		if (!revokeJudgeId) return;
		const result = buildWeek.revokeJudge(revokeJudgeId);
		report(result);
		revokeJudgeId = null;
	}

	function release() {
		const result = buildWeek.releaseResults();
		report(result);
		releaseOpen = false;
	}

	function complete() {
		const result = buildWeek.markEventComplete();
		report(result);
		completeOpen = false;
	}

	function changeAudience(teamId: string) {
		report(buildWeek.setAudienceChoice(teamId || null));
	}

	function toggleConsent(teamId: string, consent: boolean) {
		report(buildWeek.setPublicShowcaseConsent(teamId, consent));
	}

	function sendEmail(link: { teamId: string }) {
		report(buildWeek.sendResultsEmail(link.teamId));
	}

	function sendAllResults() {
		report(buildWeek.sendAllResultsEmails());
	}

	function issue() {
		report(buildWeek.issueCertificates());
	}

	async function downloadCertificate(certificate: CertificateRecord) {
		const ok = await downloadCertificatePng(certificate);
		if (!ok) {
			report({
				ok: false,
				message: 'PNG download is unavailable in this browser. Use Print to save a PDF copy.'
			});
		}
	}

	async function downloadPdf(certificate: CertificateRecord) {
		const ok = await downloadCertificatePdf(certificate);
		if (!ok) {
			report({
				ok: false,
				message: 'PDF download is unavailable in this browser. Use Print to save a PDF copy.'
			});
		}
	}

	function revokeCertificate(certificate: CertificateRecord) {
		report(buildWeek.revokeCertificate(certificate.id));
	}

	function revokeLink(link: ResultAccessLink) {
		report(buildWeek.revokeResultLink(link.id));
	}

	async function copyResultsLink(link: ResultAccessLink) {
		const path = resolve('/(site)/results/[token]', { token: link.token });
		try {
			await navigator.clipboard.writeText(`${location.origin}${path}`);
			feedbackTone = 'success';
			feedback = 'Private team results link copied.';
		} catch {
			feedbackTone = 'warning';
			feedback = `Results path: ${path}`;
		}
	}

	async function printCertificates(ids: string[]) {
		printIds = ids;
		await tick();
		await document.fonts.ready;
		document.documentElement.classList.add('printing-certificates');
		let cleaned = false;
		let fallback: ReturnType<typeof setTimeout> | undefined;
		const cleanup = () => {
			if (cleaned) return;
			cleaned = true;
			window.removeEventListener('afterprint', cleanup);
			if (fallback) clearTimeout(fallback);
			document.documentElement.classList.remove('printing-certificates');
			printIds = [];
		};
		fallback = setTimeout(cleanup, 5000);
		window.addEventListener('afterprint', cleanup);
		window.print();
	}

	function judgeReview(judgeId: string, submissionId: string) {
		return buildWeek.reviews.find(
			(review) => review.judgeId === judgeId && review.submissionId === submissionId
		);
	}

	function teamScore(submission: { id: string; projectType: 'frontend-only' | 'full-stack' }) {
		const finals = activeJudges.flatMap((judge) => {
			const review = judgeReview(judge.id, submission.id);
			if (review?.status !== 'submitted') return [];
			return [scoreBreakdown(review.scores, review.slopPenalty, submission.projectType).final];
		});
		return {
			submitted: finals.length,
			total: activeJudges.length,
			average: finals.length
				? Math.round((finals.reduce((sum, score) => sum + score, 0) / finals.length) * 100) / 100
				: null
		};
	}

	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return {
			destroy() {
				node.remove();
			}
		};
	}

	function submittedCount(judgeId: string) {
		return buildWeek.reviews.filter(
			(review) => review.judgeId === judgeId && review.status === 'submitted'
		).length;
	}
</script>

<svelte:head>
	<title>Judging — Build Week admin</title>
</svelte:head>

{#snippet certificateActions(certificate: CertificateRecord)}
	<div class="flex flex-wrap items-center gap-3">
		<button
			type="button"
			class="text-action text-accent"
			onclick={() => (previewCertificateId = certificate.id)}
		>
			Preview
		</button>
		<button
			type="button"
			class="text-action text-accent"
			onclick={() => downloadCertificate(certificate)}
			aria-label={`Download PNG certificate for ${certificate.teamName} — ${certificate.projectName}`}
		>
			<Download size={11} aria-hidden="true" /> PNG
		</button>
		<button
			type="button"
			class="text-action text-accent"
			onclick={() => downloadPdf(certificate)}
			aria-label={`Download PDF certificate for ${certificate.teamName} — ${certificate.projectName}`}
		>
			<Download size={11} aria-hidden="true" /> PDF
		</button>
		<button
			type="button"
			class="text-action text-accent"
			onclick={() => printCertificates([certificate.id])}
			aria-label={`Print certificate for ${certificate.teamName} — ${certificate.projectName}`}
		>
			<Printer size={11} aria-hidden="true" /> Print
		</button>
		{#if certificate.status === 'issued'}
			<button
				type="button"
				class="text-action hover:text-danger"
				onclick={() => revokeCertificate(certificate)}
			>
				Revoke
			</button>
		{/if}
	</div>
{/snippet}

<section class="shell py-8 sm:py-10">
	<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / judging</p>
			<h1 class="page-title text-ink">
				judging.console<span class="text-accent"><BlinkingCursor /></span>
			</h1>
			<p class="mt-3 max-w-[720px] leading-relaxed text-muted">
				Every invited judge reviews every submitted team. Inspect the scores, approve the result,
				then send each team its unlisted feedback and certificate link.
			</p>
		</div>
		<button type="button" class="btn btn-primary" onclick={() => (inviteOpen = true)}>
			<Plus size={14} aria-hidden="true" /> Invite judge
		</button>
	</div>

	<div class="panel mb-5 px-4 py-4">
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<p class="machine-label mb-1">judging.event</p>
				<p class="font-display text-[18px] font-semibold text-ink">{buildWeek.event.name}</p>
				<p class="mt-1 text-[12px] text-muted">
					{formatEventDate(buildWeek.event.buildStart, buildWeek.event.timezone)} –
					{formatEventDate(buildWeek.event.buildEnd, buildWeek.event.timezone)}
				</p>
			</div>
			<div class="flex flex-wrap items-center gap-4 text-[12px]">
				<span class="text-muted">
					{buildWeek.submissions.length}
					{buildWeek.submissions.length === 1 ? 'submitted team' : 'submitted teams'}
				</span>
				<span class="text-muted">{activeJudges.length} active judges</span>
				<a href={resolve('/admin/events')} class="text-action text-accent">Switch event</a>
			</div>
		</div>
	</div>

	{#if feedback}
		<div class="mb-5" aria-live="polite"><Notice tone={feedbackTone}>{feedback}</Notice></div>
	{/if}

	<div class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Active judges</p>
			<p class="font-mono text-2xl text-ink">{activeJudges.length}</p>
		</div>
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Submissions</p>
			<p class="font-mono text-2xl text-ink">{buildWeek.submissions.length}</p>
		</div>
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Reviews submitted</p>
			<p class="font-mono text-2xl text-ink">{submittedReviews} / {requiredReviews}</p>
		</div>
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Release status</p>
			<p
				class="text-sm {buildWeek.resultRelease
					? 'text-success'
					: canRelease
						? 'text-accent'
						: 'text-warning'}"
			>
				{buildWeek.resultRelease
					? 'Results approved'
					: activeJudges.length === 0
						? 'No active judges'
						: buildWeek.submissions.length === 0
							? 'No submissions'
							: canRelease
								? 'Ready to release'
								: `${missingReviews} missing`}
			</p>
		</div>
	</div>

	<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.5fr)]">
		<div class="min-w-0 space-y-5">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">teams.scores</span>
					<span class="text-xs text-muted">Every judge reviews every team</span>
				</div>
				{#if buildWeek.submissions.length && buildWeek.judges.length}
					<div class="divide-y divide-line md:hidden">
						{#each buildWeek.submissions as submission (submission.id)}
							{@const team = buildWeek.teams.find((entry) => entry.id === submission.teamId)}
							{@const score = teamScore(submission)}
							<div class="px-4 py-4">
								<div class="flex items-start justify-between gap-3">
									<div>
										<p class="font-medium text-ink">{team?.name ?? 'Unknown team'}</p>
										<p class="mt-1 text-xs text-muted">{submission.projectName}</p>
										<p class="mt-1 text-xs text-muted">
											{submission.projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'}
										</p>
									</div>
									<div class="text-right">
										<p class="font-mono text-lg text-accent">
											{score.average === null ? '—' : score.average.toFixed(2)}
										</p>
										<p class="text-[11px] text-muted">{score.submitted}/{score.total} reviews</p>
									</div>
								</div>
								<details class="mt-4 border-t border-line pt-3">
									<summary class="cursor-pointer text-[12px] text-accent">
										Judge breakdown and feedback
									</summary>
									<div class="mt-3 space-y-4">
										{#each activeJudges as judge (judge.id)}
											{@const review = judgeReview(judge.id, submission.id)}
											{#if review?.status === 'submitted'}
												<div>
													<p class="text-[12px] text-ink">
														{judge.name}
														<span class="text-muted">
															· {scoreBreakdown(
																review.scores,
																review.slopPenalty,
																submission.projectType
															).final}/100
														</span>
													</p>
													<ul
														class="mt-1 grid gap-x-4 gap-y-1 text-[11px] text-muted sm:grid-cols-2"
													>
														{#each RUBRIC as criterion (criterion.key)}
															{#if !(criterion.key === 'backendDeployment' && submission.projectType === 'frontend-only')}
																<li class="flex justify-between gap-2">
																	<span>{criterion.label}</span>
																	<span class="font-mono">
																		{review.scores[criterion.key]}/{criterion.max}
																	</span>
																</li>
															{/if}
														{/each}
													</ul>
													<p class="mt-2 text-[11px] text-muted">{review.feedback.overall}</p>
												</div>
											{/if}
										{/each}
									</div>
								</details>
								<div class="mt-4 space-y-2">
									{#each buildWeek.judges.filter((judge) => judge.status === 'active') as judge (judge.id)}
										{@const review = judgeReview(judge.id, submission.id)}
										<div
											class="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
										>
											<span class="text-xs text-muted">{judge.name}</span>
											{#if review?.status === 'submitted'}
												<span
													class="inline-flex items-center gap-1.5 font-mono text-xs text-success"
												>
													<Check size={11} aria-hidden="true" />
													{scoreBreakdown(review.scores, review.slopPenalty, submission.projectType)
														.final}
												</span>
											{:else if review?.status === 'draft'}
												<span class="inline-flex items-center gap-1.5 text-xs text-warning">
													<Clock3 size={11} aria-hidden="true" /> Draft
												</span>
											{:else}
												<span class="inline-flex items-center gap-1.5 text-xs text-muted">
													<CircleDashed size={11} aria-hidden="true" /> Missing
												</span>
											{/if}
										</div>
									{/each}
								</div>
							</div>
						{/each}
					</div>
					<div class="hidden overflow-x-auto md:block">
						<table class="data-table min-w-[860px]">
							<thead>
								<tr>
									<th>Submission</th>
									{#each buildWeek.judges.filter((judge) => judge.status === 'active') as judge (judge.id)}
										<th>{judge.name}</th>
									{/each}
									<th>Final</th>
								</tr>
							</thead>
							<tbody>
								{#each buildWeek.submissions as submission (submission.id)}
									{@const team = buildWeek.teams.find((entry) => entry.id === submission.teamId)}
									{@const score = teamScore(submission)}
									<tr>
										<td>
											<p class="font-medium text-ink">{team?.name ?? 'Unknown team'}</p>
											<p class="mt-1 text-xs text-muted">{submission.projectName}</p>
											<p class="mt-1 text-xs text-muted">
												{submission.projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'}
											</p>
										</td>
										{#each buildWeek.judges.filter((judge) => judge.status === 'active') as judge (judge.id)}
											{@const review = judgeReview(judge.id, submission.id)}
											<td>
												{#if review?.status === 'submitted'}
													<span
														class="inline-flex items-center gap-1.5 font-mono text-xs text-success"
													>
														<Check size={11} aria-hidden="true" />
														{scoreBreakdown(
															review.scores,
															review.slopPenalty,
															submission.projectType
														).final}
													</span>
												{:else if review?.status === 'draft'}
													<span class="inline-flex items-center gap-1.5 text-xs text-warning">
														<Clock3 size={11} aria-hidden="true" /> Draft
													</span>
												{:else}
													<span class="inline-flex items-center gap-1.5 text-xs text-muted">
														<CircleDashed size={11} aria-hidden="true" /> Missing
													</span>
												{/if}
											</td>
										{/each}
										<td>
											<p class="font-mono text-sm text-accent">
												{score.average === null ? '—' : score.average.toFixed(2)}
											</p>
											<p class="mt-1 text-[11px] text-muted">
												{score.submitted}/{score.total}
											</p>
										</td>
									</tr>
									<tr>
										<td colspan={activeJudges.length + 2} class="bg-canvas/40">
											<details>
												<summary class="cursor-pointer py-2 text-[12px] text-accent">
													Judge breakdown and feedback
												</summary>
												<div class="grid gap-4 py-3 md:grid-cols-2">
													{#each activeJudges as judge (judge.id)}
														{@const review = judgeReview(judge.id, submission.id)}
														{#if review?.status === 'submitted'}
															<div class="border border-line bg-surface px-3 py-3">
																<p class="text-[12px] text-ink">
																	{judge.name}
																	<span class="text-muted">
																		· {scoreBreakdown(
																			review.scores,
																			review.slopPenalty,
																			submission.projectType
																		).final}/100
																	</span>
																</p>
																<ul class="mt-2 space-y-1 text-[11px] text-muted">
																	{#each RUBRIC as criterion (criterion.key)}
																		{#if !(criterion.key === 'backendDeployment' && submission.projectType === 'frontend-only')}
																			<li class="flex justify-between gap-3">
																				<span>{criterion.label}</span>
																				<span class="font-mono">
																					{review.scores[criterion.key]}/{criterion.max}
																				</span>
																			</li>
																		{/if}
																	{/each}
																</ul>
																<p class="mt-2 text-[11px] leading-relaxed text-muted">
																	{review.feedback.overall}
																</p>
															</div>
														{/if}
													{/each}
												</div>
											</details>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<div class="px-5 py-10 text-center text-sm text-muted">
						Submissions and active judges are both required before judging can begin.
					</div>
				{/if}
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">results.approval</span>
					<span class="text-xs text-muted">NORMALISED RANK · RAW CAPPED AVERAGE</span>
				</div>
				<div class="px-5 py-5">
					{#if buildWeek.resultRelease}
						<div class="mb-4 flex items-start gap-3">
							<div
								class="flex size-10 shrink-0 items-center justify-center border border-success-border bg-success-surface text-success"
							>
								<Check size={18} aria-hidden="true" />
							</div>
							<div>
								<p class="font-semibold text-ink">Results approved</p>
								<p class="mt-1 text-xs text-muted">
									{formatSubmittedAt(buildWeek.resultRelease.releasedAt)} · private links prepared
								</p>
							</div>
						</div>
						<div class="space-y-2">
							{#each buildWeek.resultRelease.entries as entry (entry.submissionId)}
								<div class="flex items-center justify-between border border-line px-4 py-3">
									<div class="flex items-center gap-3">
										<span class="font-mono text-xs text-muted">
											{String(entry.rank).padStart(2, '0')}
										</span>
										<div>
											<p class="text-sm text-ink">{entry.teamName}</p>
											<p class="mt-1 text-xs text-muted">
												rank {String(entry.rank).padStart(2, '0')} · {entry.normalizedScore.toFixed(
													2
												)}/100 · {entry.reviewCount} judge {entry.reviewCount === 1
													? 'review'
													: 'reviews'}
											</p>
										</div>
									</div>
									<span class="font-mono text-lg text-accent">{entry.averageScore.toFixed(2)}</span>
								</div>
							{/each}
						</div>
						<div class="mt-4 border-t border-line pt-4">
							{#if buildWeek.event.completedAt}
								<Notice tone="success">
									This event is complete and read-only. The archive keeps final scores, teams, and
									winners, and results emails can still be resent.
								</Notice>
								<a
									href={resolve('/admin/events/[id]', { id: buildWeek.activeEventId })}
									class="btn btn-secondary mt-3"
								>
									View event archive
								</a>
							{:else}
								<button
									type="button"
									class="btn btn-secondary"
									onclick={() => (completeOpen = true)}
								>
									<Check size={14} aria-hidden="true" /> Mark event complete
								</button>
								<p class="mt-2 text-xs text-muted">
									Completion locks configuration, teams, judging, and results. Results emails stay
									available.
								</p>
							{/if}
						</div>
					{:else}
						{#if teamReadiness.length}
							<div class="mb-4 space-y-1.5">
								{#each teamReadiness as team (team.teamName + team.projectName)}
									<div
										class="flex flex-wrap items-center justify-between gap-2 border border-line px-3 py-1.5 text-xs"
									>
										<span class="text-ink">
											{team.teamName}
											<span class="text-muted">· {team.projectName}</span>
										</span>
										<span class={team.ready ? 'text-success' : 'text-warning'}>
											{team.submitted}/{team.total}
											{team.ready ? 'ready' : 'waiting'}
										</span>
									</div>
								{/each}
							</div>
						{/if}
						<p class="text-sm leading-relaxed text-muted">
							Approval becomes available when every active judge has submitted a score for every
							project. Check the team scores above, then approve once to finalise ranks, awards,
							private links, and certificates. Sending each team’s email stays a separate step.
						</p>
						{#if missingReviews}
							<Notice tone="warning">
								{missingReviews} required {missingReviews === 1 ? 'review is' : 'reviews are'} still missing.
							</Notice>
						{/if}
						<button
							type="button"
							class="btn btn-primary mt-4"
							disabled={!canRelease}
							onclick={() => (releaseOpen = true)}
						>
							<Gavel size={14} aria-hidden="true" /> Review &amp; approve
						</button>
					{/if}
				</div>
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label flex items-center gap-2 text-accent">
						<Award size={13} aria-hidden="true" /> awards.certificates
					</span>
					<span class="text-xs text-muted">PRIVATE LINKS · 90 DAYS</span>
				</div>
				{#if !releasedResults}
					<div class="px-5 py-5 text-sm leading-relaxed text-muted">
						Approve results to prepare awards, private team links, and certificates.
					</div>
				{:else}
					<div class="space-y-5 px-5 py-5">
						<div>
							<p class="machine-label mb-2">First place</p>
							{#if firstPlaceAwards.length}
								<div class="space-y-2">
									{#each firstPlaceAwards as award (award.teamId)}
										<div
											class="flex flex-wrap items-center justify-between gap-2 border border-line px-3 py-2"
										>
											<span class="text-sm text-ink">{award.teamName}</span>
											<span class="font-mono text-[10px] tracking-[0.08em] text-accent uppercase">
												{award.joint ? 'joint first' : 'first place'}
											</span>
										</div>
									{/each}
								</div>
							{:else}
								<p class="text-sm text-muted">No first-place award recorded.</p>
							{/if}
						</div>

						<div>
							<label class="field-label" for="audience-team">Audience choice</label>
							<select
								id="audience-team"
								class="select"
								value={audienceAward?.teamId ?? ''}
								onchange={(event) => changeAudience(event.currentTarget.value)}
							>
								<option value="">No audience award</option>
								{#each releasedResults.entries as entry (entry.teamId)}
									<option value={entry.teamId}>{entry.teamName}</option>
								{/each}
							</select>
							<p class="field-help">
								Recorded manually by the organiser. It is independent of the judges’ ranking.
							</p>
						</div>

						{#if showcaseTeams.length}
							<fieldset>
								<legend class="field-label">Public showcase consent</legend>
								<div class="space-y-2">
									{#each showcaseTeams as team (team.teamId)}
										<label class="flex items-center gap-2 text-sm text-muted">
											<input
												type="checkbox"
												checked={team.consent}
												onchange={(event) =>
													toggleConsent(team.teamId, event.currentTarget.checked)}
											/>
											Show {team.teamName} on the public winners page
										</label>
									{/each}
								</div>
								<p class="field-help">
									Only approved first place and Audience Choice teams appear.
								</p>
							</fieldset>
						{/if}

						<div>
							<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
								<p class="machine-label">Private team results links</p>
								{#if audienceRecorded}
									<button type="button" class="text-action text-accent" onclick={sendAllResults}>
										<Mail size={11} aria-hidden="true" /> Send all unsent
									</button>
								{/if}
							</div>
							<p class="mb-3 text-xs leading-relaxed text-muted">
								Each link is reusable by every team member and expires 90 days after approval. Open
								a link to review the result, then send that team’s email when you are ready.
							</p>
							<div class="space-y-2">
								{#each resultLinks as link (link.id)}
									<div
										class="flex flex-wrap items-center justify-between gap-2 border border-line px-3 py-2"
									>
										<div>
											<p class="text-sm text-ink">{link.teamName}</p>
											{#if link.projectName}
												<p class="text-xs text-muted">{link.projectName}</p>
											{/if}
											<p class="text-xs text-muted">
												{link.revokedAt
													? 'Revoked'
													: `Expires ${formatSubmittedAt(link.expiresAt)}`}
											</p>
											{#if link.emailSentAt}
												<p class="text-xs text-success">
													Email recorded {formatSubmittedAt(link.emailSentAt)}
												</p>
											{/if}
										</div>
										<div class="flex flex-wrap items-center gap-3">
											<a
												href={resolve('/(site)/results/[token]', { token: link.token })}
												target="_blank"
												rel="noreferrer"
												class="text-action text-accent"
												aria-label={`Open results link for ${link.teamName}`}
											>
												Open
											</a>
											<button
												type="button"
												class="text-action text-accent"
												onclick={() => copyResultsLink(link)}
											>
												<Copy size={11} aria-hidden="true" /> Copy
											</button>
											{#if !link.revokedAt}
												{#if audienceRecorded}
													<button
														type="button"
														class="text-action text-accent"
														onclick={() => sendEmail(link)}
														aria-label={`Send results email to ${link.teamName}`}
													>
														<Mail size={11} aria-hidden="true" />
														{link.emailSentAt ? 'Resend email' : 'Send email'}
													</button>
												{:else}
													<span class="text-[11px] text-warning">
														Record Audience Choice first
													</span>
												{/if}
												<button
													type="button"
													class="text-action hover:text-danger"
													onclick={() => revokeLink(link)}
												>
													Revoke
												</button>
											{/if}
										</div>
									</div>
								{/each}
							</div>
						</div>

						<p class="text-xs leading-relaxed text-muted">
							Team certificates are generated automatically. One certificate is issued per team,
							listing the project and all team members. Second place remains a rank announcement
							with no certificate.
						</p>
					</div>

					{#if buildWeek.certificates.length}
						<div class="border-t border-line md:hidden">
							{#each buildWeek.certificates as certificate (certificate.id)}
								<div class="border-b border-line px-4 py-4 last:border-b-0">
									<div class="flex items-start justify-between gap-3">
										<div class="min-w-0">
											<p class="text-sm text-ink">{certificate.teamName}</p>
											<p class="mt-1 text-xs text-muted">{certificate.projectName}</p>
											<p class="mt-1 text-xs text-muted">{certificate.awardLabel}</p>
											<p class="mt-1 font-mono text-[10px] text-muted">
												{certificate.reference}
											</p>
										</div>
										<span
											class="shrink-0 font-mono text-[10px] uppercase {certificate.status ===
											'issued'
												? 'text-success'
												: 'text-danger'}"
										>
											{certificate.status}
										</span>
									</div>
									<div class="mt-3">
										{@render certificateActions(certificate)}
									</div>
								</div>
							{/each}
						</div>
						<div class="hidden overflow-x-auto border-t border-line md:block">
							<table class="data-table min-w-[980px]">
								<thead>
									<tr>
										<th>Team</th>
										<th>Project</th>
										<th>Award</th>
										<th>Members</th>
										<th>Reference</th>
										<th>Status</th>
										<th>Actions</th>
									</tr>
								</thead>
								<tbody>
									{#each buildWeek.certificates as certificate (certificate.id)}
										<tr>
											<td class="text-ink">{certificate.teamName}</td>
											<td>{certificate.projectName}</td>
											<td>{certificate.awardLabel}</td>
											<td class="text-xs text-muted">{certificate.members.join(', ')}</td>
											<td class="font-mono text-xs">{certificate.reference}</td>
											<td>
												<span
													class="font-mono text-[10px] uppercase {certificate.status === 'issued'
														? 'text-success'
														: 'text-danger'}"
												>
													{certificate.status}
												</span>
											</td>
											<td>{@render certificateActions(certificate)}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}

					{#if !buildWeek.certificates.length && buildWeek.resultRelease}
						<div class="border-t border-line px-5 py-4">
							<button type="button" class="btn btn-secondary" onclick={issue}>
								<Award size={14} aria-hidden="true" /> Generate team certificates
							</button>
						</div>
					{/if}

					{#if previewCertificate}
						<div class="border-t border-line px-5 py-5">
							<div
								class="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(240px,0.5fr)] xl:items-start"
							>
								<Certificate certificate={previewCertificate} />
								<div class="text-sm">
									<p class="machine-label mb-3">Certificate summary</p>
									<dl class="space-y-3">
										<div>
											<dt class="machine-label text-[10px]">Team</dt>
											<dd class="text-ink">{previewCertificate.teamName}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Project</dt>
											<dd class="text-ink">{previewCertificate.projectName}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Award</dt>
											<dd class="text-ink">{previewCertificate.awardLabel}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Members</dt>
											<dd class="text-ink">{previewCertificate.members.join(', ')}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Event</dt>
											<dd class="text-ink">{previewCertificate.eventName}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Dates</dt>
											<dd class="text-ink">{previewCertificate.eventDates}</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Reference</dt>
											<dd class="font-mono text-xs text-ink">
												{previewCertificate.reference}
											</dd>
										</div>
										<div>
											<dt class="machine-label text-[10px]">Status</dt>
											<dd class="text-ink">{previewCertificate.status}</dd>
										</div>
									</dl>
									<div class="mt-4 flex flex-col gap-2">
										<button
											type="button"
											class="btn btn-secondary"
											onclick={() => downloadCertificate(previewCertificate)}
										>
											<Download size={14} aria-hidden="true" /> Download PNG
										</button>
										<button
											type="button"
											class="btn btn-secondary"
											onclick={() => downloadPdf(previewCertificate)}
										>
											<Download size={14} aria-hidden="true" /> Download PDF
										</button>
										<button
											type="button"
											class="btn btn-secondary"
											onclick={() => printCertificates([previewCertificate.id])}
										>
											<Printer size={14} aria-hidden="true" /> Print certificate
										</button>
									</div>
								</div>
							</div>
						</div>
					{/if}
				{/if}
			</div>
		</div>

		<div class="panel min-w-0">
			<div class="panel-header">
				<span class="machine-label text-accent">judge.roster</span>
				<span class="text-xs text-muted">{buildWeek.judges.length} INVITED</span>
			</div>
			<div>
				{#each buildWeek.judges as judge (judge.id)}
					<div class="border-b border-line px-4 py-4 last:border-b-0">
						<div class="flex items-start justify-between gap-3">
							<div>
								<p class="text-sm font-medium text-ink">{judge.name}</p>
								<p class="mt-1 text-xs break-all text-muted">{judge.email}</p>
							</div>
							<span
								class="shrink-0 font-mono text-[10px] uppercase {judge.status === 'active'
									? 'text-success'
									: judge.status === 'revoked'
										? 'text-danger'
										: 'text-warning'}"
							>
								{judge.status}
							</span>
						</div>
						<div class="mt-3 flex flex-wrap items-center gap-3 text-xs">
							<span class="text-muted">
								{submittedCount(judge.id)}
								{submittedCount(judge.id) === 1 ? 'review' : 'reviews'} submitted
							</span>
							{#if judge.status !== 'revoked'}
								<button
									type="button"
									class="text-action text-accent"
									onclick={() => copyInvite(judge)}
								>
									<Copy size={11} aria-hidden="true" /> Copy invite
								</button>
							{/if}
							{#if judge.status === 'active' || judge.status === 'invited'}
								<button
									type="button"
									class="text-action hover:text-danger"
									onclick={() => (revokeJudgeId = judge.id)}
								>
									<UserRoundX size={11} aria-hidden="true" /> Revoke
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
			<div class="border-t border-line px-4 py-3">
				<a href={resolve('/judge/access')} class="text-action text-accent">
					Open judge access page <ArrowRight size={11} aria-hidden="true" />
				</a>
			</div>
		</div>
	</div>
</section>

<div class="certificate-print-root" aria-hidden="true" use:portal>
	{#each buildWeek.certificates.filter( (item) => printIds.includes(item.id) ) as certificate (certificate.id)}
		<Certificate {certificate} print />
	{/each}
</div>

<Modal open={inviteOpen} title="Invite a judge" onclose={() => (inviteOpen = false)}>
	<form id="invite-judge-form" onsubmit={invite} novalidate>
		<div>
			<label class="field-label" for="judge-name">Judge name *</label>
			<input
				id="judge-name"
				class="input"
				class:is-invalid={inviteErrors.name}
				bind:value={inviteName}
				type="text"
				placeholder="Judge name"
				aria-invalid={Boolean(inviteErrors.name)}
			/>
			{#if inviteErrors.name}<p class="field-error">{inviteErrors.name}</p>{/if}
		</div>
		<div class="mt-4">
			<label class="field-label" for="judge-email">Email address *</label>
			<input
				id="judge-email"
				class="input"
				class:is-invalid={inviteErrors.email}
				bind:value={inviteEmail}
				type="email"
				placeholder="judge@example.com"
				aria-invalid={Boolean(inviteErrors.email)}
			/>
			{#if inviteErrors.email}
				<p class="field-error">{inviteErrors.email}</p>
			{:else}
				<p class="field-help">
					Copy the invitation link from the roster and share it privately with the judge.
				</p>
			{/if}
		</div>
	</form>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (inviteOpen = false)}>
			Cancel
		</button>
		<button type="submit" form="invite-judge-form" class="btn btn-primary">
			<Mail size={14} aria-hidden="true" /> Invite judge
		</button>
	{/snippet}
</Modal>

<Modal
	open={Boolean(revokeJudgeId)}
	title="Revoke judge access?"
	onclose={() => (revokeJudgeId = null)}
>
	<p>
		Revoke <span class="text-ink">{revokingJudge?.name}</span>? They will be signed out and their
		unused invitation will stop working. Submitted reviews remain recorded.
	</p>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (revokeJudgeId = null)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={revoke}>Revoke access</button>
	{/snippet}
</Modal>

<Modal open={releaseOpen} title="Approve final results?" onclose={() => (releaseOpen = false)}>
	<p>
		This finalises normalised ranks, awards, anonymous feedback, one reusable private results link
		per team, and participation certificates. Results are not sent to teams yet.
	</p>
	<div class="mt-4 space-y-2 border border-line bg-canvas px-4 py-3 text-sm">
		<p>{activeJudges.length} active {activeJudges.length === 1 ? 'judge' : 'judges'}</p>
		<p>
			{buildWeek.submissions.length}
			{buildWeek.submissions.length === 1 ? 'submission' : 'submissions'}
		</p>
		<p>{submittedReviews} submitted reviews</p>
	</div>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (releaseOpen = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={release}>
			<Gavel size={14} aria-hidden="true" /> Approve results
		</button>
	{/snippet}
</Modal>

<Modal open={completeOpen} title="Mark event complete?" onclose={() => (completeOpen = false)}>
	<p>
		This closes {buildWeek.event.name} and makes its configuration, teams, judging, and results read-only.
		The archive keeps final scores and winners, and results emails can still be resent.
	</p>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (completeOpen = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={complete}>
			<Check size={14} aria-hidden="true" /> Mark complete
		</button>
	{/snippet}
</Modal>
