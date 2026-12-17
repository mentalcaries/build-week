<script lang="ts">
	import {
		ArrowLeft,
		ArrowUpRight,
		ChevronDown,
		Download,
		MessageSquareQuote,
		Trophy
	} from '@lucide/svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { downloadCertificatePdf, downloadCertificatePng } from '#lib/certificates/render.js';
	import { PROJECT_CAPS } from '#lib/judging/rubric.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';

	const token = $derived(page.params.token ?? '');
	const view = $derived(buildWeek.resolveTeamResult(token));
	const submission = $derived(
		view.entry
			? buildWeek.submissions.find((entry) => entry.id === view.entry?.submissionId)
			: undefined
	);
	const issuedCertificates = $derived(
		view.certificates.filter((certificate) => certificate.status === 'issued')
	);
	const awardLabels = $derived(
		view.awards.length
			? view.awards.map((award) => award.label)
			: view.state === 'ok'
				? ['Participation']
				: []
	);
	const summarySections = [
		{ key: 'strengths', label: 'Strengths' },
		{ key: 'improvements', label: 'Improvements' },
		{ key: 'overall', label: 'Overall' }
	] as const;

	async function downloadPng(certificateId: string) {
		const certificate = issuedCertificates.find((entry) => entry.id === certificateId);
		if (certificate) await downloadCertificatePng(certificate);
	}

	async function downloadPdf(certificateId: string) {
		const certificate = issuedCertificates.find((entry) => entry.id === certificateId);
		if (certificate) await downloadCertificatePdf(certificate);
	}
</script>

<svelte:head>
	<title>Team results — Build Week</title>
	<meta name="robots" content="noindex,nofollow,noarchive" />
</svelte:head>

<section class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)/register')} class="text-action mb-7">
		<ArrowLeft size={12} aria-hidden="true" /> Back to Build Week
	</a>

	{#if view.state !== 'ok'}
		<div class="panel mx-auto max-w-[720px] px-6 py-10">
			<p class="machine-label mb-3 text-warning">Team results</p>
			{#if view.state === 'unknown' || view.state === 'revoked'}
				<h1 class="page-title text-ink">This results link is not available_</h1>
				<p class="mt-4 leading-relaxed text-muted">
					The link may be invalid, expired, or revoked. Ask the organiser for a current team results
					link.
				</p>
			{:else if view.state === 'expired'}
				<h1 class="page-title text-ink">This results link has expired_</h1>
				<p class="mt-4 leading-relaxed text-muted">
					Private team links are reusable for 90 days after release. Ask the organiser for a new
					link if you still need your results.
				</p>
			{:else if view.state === 'not-released'}
				<h1 class="page-title text-ink">Results are not released yet_</h1>
				<p class="mt-4 leading-relaxed text-muted">
					The organiser is still finalising judging. Your team link will become active when results
					are released.
				</p>
			{:else}
				<h1 class="page-title text-ink">No released result for this team_</h1>
				<p class="mt-4 leading-relaxed text-muted">
					Contact the organiser if you believe this is incorrect.
				</p>
			{/if}
			<a href={resolve('/(site)/register')} class="btn btn-secondary mt-6">Return to Build Week</a>
		</div>
	{:else}
		<div
			class="grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(480px,1.2fr)] lg:gap-14"
		>
			<aside class="lg:sticky lg:top-8">
				<p class="machine-label mb-4 text-accent">Build Week / private team results</p>
				<h1 class="display-title text-ink">Your<br />results<BlinkingCursor /></h1>
				<p class="mt-5 max-w-[420px] leading-relaxed text-muted">
					These results were released for <span class="text-ink">{view.team?.name}</span>. The link
					is reusable by your team and expires 90 days after release.
				</p>
				<div class="mt-6 border border-line bg-surface px-4 py-4 text-sm">
					<p class="machine-label mb-1">Team</p>
					<p class="text-ink">{view.team?.name}</p>
					<p class="mt-3 font-mono text-xs text-muted">{view.team?.code}</p>
				</div>
				{#if awardLabels.length}
					<div class="mt-4 border border-line bg-surface px-4 py-4">
						<p class="machine-label mb-2 flex items-center gap-2 text-accent">
							<Trophy size={13} aria-hidden="true" /> Recognition
						</p>
						<p class="text-sm text-ink">{awardLabels.join(' · ')}</p>
					</div>
				{/if}
			</aside>

			<div class="space-y-5">
				{#if submission}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label text-accent">Project summary</span>
							<span class="text-xs text-muted">
								{submission.projectType === 'full-stack' ? 'FULL-STACK' : 'FRONTEND ONLY'}
							</span>
						</div>
						<div class="space-y-4 px-5 py-5">
							<div>
								<p class="machine-label mb-1">Project</p>
								<p class="text-lg font-semibold text-ink">{submission.projectName}</p>
							</div>
							<div>
								<p class="machine-label mb-1">About the project</p>
								<p class="text-sm leading-relaxed whitespace-pre-line text-muted">
									{submission.about}
								</p>
							</div>
							<div>
								<p class="machine-label mb-1">Challenge and solution</p>
								<p class="text-sm leading-relaxed whitespace-pre-line text-muted">
									{submission.challenge}
								</p>
							</div>
						</div>
					</div>
				{/if}

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-success">Results released</span>
						<span class="text-xs text-muted">
							{view.release ? formatSubmittedAt(view.release.releasedAt) : ''}
						</span>
					</div>
					<div class="px-5 py-6">
						<div class="flex flex-wrap items-start justify-between gap-4">
							<div>
								<p class="machine-label mb-1">Final average</p>
								<p class="font-display text-4xl font-bold text-ink">
									{view.entry?.averageScore.toFixed(2)}
									<span class="text-lg text-muted">
										/ {PROJECT_CAPS[view.entry?.projectType ?? 'frontend-only']}
									</span>
								</p>
								<p class="mt-2 text-xs text-muted">
									Average of {view.entry?.reviewCount} independent judge scores
								</p>
							</div>
							<div class="border border-line px-3 py-2 text-center">
								<p class="machine-label mb-1">Rank</p>
								<p class="font-mono text-xl text-accent">
									{String(view.entry?.rank ?? 0).padStart(2, '0')}
								</p>
							</div>
						</div>
						<div class="mt-5 border-t border-line pt-4">
							<p class="machine-label mb-1">Normalised score</p>
							<p class="font-mono text-sm text-muted">
								{view.entry?.normalizedScore.toFixed(2)} / 100
								<span class="text-muted"> · adjusted for the project type cap </span>
							</p>
						</div>
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label flex items-center gap-2 text-accent">
							<MessageSquareQuote size={13} aria-hidden="true" /> combined.feedback
						</span>
						<span class="text-xs text-muted">DEDUPLICATED SUMMARY</span>
					</div>
					<div class="grid gap-5 px-5 py-5 sm:grid-cols-2">
						{#each summarySections as section (section.key)}
							{@const items = view.summary?.[section.key] ?? []}
							<div class="border-l-2 border-accent/50 pl-4">
								<p class="machine-label mb-2">{section.label}</p>
								{#if items.length}
									<ul class="space-y-2 text-sm leading-relaxed text-muted">
										{#each items as item (item.text)}
											<li>
												{item.text}
												{#if item.mentions > 1}
													<span class="ml-1 font-mono text-[11px] text-accent">
														×{item.mentions}
													</span>
												{/if}
											</li>
										{/each}
									</ul>
								{:else}
									<p class="text-sm text-muted">No comments recorded.</p>
								{/if}
							</div>
						{/each}
					</div>
				</div>

				<details class="panel">
					<summary class="panel-header cursor-pointer">
						<span class="machine-label text-accent">Full reviews</span>
						<span class="flex items-center gap-2 text-xs text-muted">
							{view.entry?.feedback.length ?? 0} ANONYMISED
							{view.entry?.feedback.length === 1 ? 'REVIEW' : 'REVIEWS'}
							<span class="review-chevron">
								<ChevronDown size={14} aria-hidden="true" />
							</span>
						</span>
					</summary>
					<div class="space-y-4 px-5 py-5">
						{#each view.entry?.feedback ?? [] as item, index (index)}
							<div class="border-l-2 border-line pl-4">
								<p class="machine-label mb-2">Review {String(index + 1).padStart(2, '0')}</p>
								<div class="space-y-2 text-sm leading-relaxed text-muted">
									<p><span class="text-ink">Strengths:</span> {item.strengths}</p>
									<p><span class="text-ink">Improvements:</span> {item.improvements}</p>
									{#if item.overall}
										<p><span class="text-ink">Overall:</span> {item.overall}</p>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</details>

				{#if issuedCertificates.length}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label text-accent">team certificate</span>
							<span class="text-xs text-muted">ONE PER TEAM</span>
						</div>
						<div class="divide-y divide-line">
							{#each issuedCertificates as certificate (certificate.id)}
								<div class="px-5 py-4">
									<div class="flex flex-wrap items-start justify-between gap-3">
										<div class="min-w-0">
											<p class="text-sm text-ink">{certificate.projectName}</p>
											<p class="mt-1 text-xs text-muted">
												{certificate.teamName} · {certificate.awardLabel}
											</p>
											<p class="mt-1 text-xs text-muted">
												{certificate.members.join(', ')}
											</p>
											<p class="mt-1 font-mono text-[10px] text-muted">
												{certificate.reference}
											</p>
										</div>
										<div class="flex flex-wrap gap-2">
											<button
												type="button"
												class="btn btn-secondary"
												onclick={() => downloadPng(certificate.id)}
												aria-label={`Download PNG certificate for ${certificate.teamName} — ${certificate.projectName}`}
											>
												<Download size={14} aria-hidden="true" /> PNG
											</button>
											<button
												type="button"
												class="btn btn-secondary"
												onclick={() => downloadPdf(certificate.id)}
												aria-label={`Download PDF certificate for ${certificate.teamName} — ${certificate.projectName}`}
											>
												<Download size={14} aria-hidden="true" /> PDF
											</button>
										</div>
									</div>
								</div>
							{/each}
						</div>
					</div>
				{:else if view.participants.length}
					<Notice tone="info">The team certificate is being prepared by the organiser.</Notice>
				{/if}

				{#if submission}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label text-accent">Project links</span>
							<span class="text-xs text-muted">PUBLIC</span>
						</div>
						<div class="space-y-3 px-5 py-5">
							<!-- eslint-disable svelte/no-navigation-without-resolve -->
							<a
								href={submission.appUrl}
								class="text-action text-accent"
								target="_blank"
								rel="noreferrer"
							>
								Live application <ArrowUpRight size={12} aria-hidden="true" />
							</a>
							{#each submission.repositories as repository (repository)}
								<a
									href={repository}
									class="text-action block text-accent"
									target="_blank"
									rel="noreferrer"
								>
									{repository}
									<ArrowUpRight size={12} aria-hidden="true" />
								</a>
							{/each}
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</div>
					</div>
				{/if}

				<a href={resolve('/(site)/register')} class="btn btn-secondary w-full">Return to event</a>
			</div>
		</div>
	{/if}
</section>

<style>
	.review-chevron {
		transition: transform 160ms ease;
	}

	details[open] .review-chevron {
		transform: rotate(180deg);
	}
</style>
