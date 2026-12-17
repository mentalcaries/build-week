<script lang="ts">
	import { ArrowRight, Check, CircleDashed, Clock3, ShieldCheck } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';

	const judge = $derived(
		buildWeek.judges.find((entry) => entry.id === buildWeek.judgeSession?.judgeId) ?? null
	);
	const assignments = $derived(
		buildWeek.submissions.map((submission) => {
			const team = buildWeek.teams.find((entry) => entry.id === submission.teamId);
			const review = buildWeek.reviews.find(
				(entry) => entry.submissionId === submission.id && entry.judgeId === judge?.id
			);
			return { submission, team, review };
		})
	);
	const submittedCount = $derived(
		assignments.filter((entry) => entry.review?.status === 'submitted').length
	);
</script>

<svelte:head>
	<title>Judge dashboard — Build Week</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">judge.console / assigned reviews</p>
			<h1 class="page-title text-ink">Review queue</h1>
			<p class="mt-3 max-w-[720px] leading-relaxed text-muted">
				Welcome, {judge?.name ?? 'judge'}. Review each project independently against the published
				criteria. Your scores and feedback stay private until results are released.
			</p>
		</div>
		<div class="flex items-center gap-3 border border-line bg-surface px-4 py-3">
			<ShieldCheck size={18} class="text-accent" aria-hidden="true" />
			<div>
				<p class="font-mono text-sm text-ink">{submittedCount} / {assignments.length}</p>
				<p class="text-xs text-muted">reviews submitted</p>
			</div>
		</div>
	</div>

	<div class="mb-5">
		<Notice tone="info">
			Judging is blind and independent. You cannot see other judges’ scores or feedback. Submitted
			scores are final and cannot be edited.
		</Notice>
	</div>

	<div class="panel">
		<div class="panel-header">
			<span class="machine-label text-accent">Assigned submissions</span>
			<span class="text-xs text-muted">
				{assignments.length}
				{assignments.length === 1 ? 'PROJECT' : 'PROJECTS'}
			</span>
		</div>
		{#if assignments.length}
			<div class="divide-y divide-line md:hidden">
				{#each assignments as assignment (assignment.submission.id)}
					<div class="px-4 py-4">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="font-semibold text-ink">{assignment.team?.name ?? 'Unknown team'}</p>
								<p class="mt-1 line-clamp-2 text-xs text-muted">{assignment.submission.about}</p>
							</div>
							{#if assignment.review?.status === 'submitted'}
								<Check size={15} class="shrink-0 text-success" aria-hidden="true" />
							{:else}
								<CircleDashed size={15} class="shrink-0 text-muted" aria-hidden="true" />
							{/if}
						</div>
						<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
							<span>
								{assignment.submission.projectType === 'full-stack'
									? 'Full-stack'
									: 'Frontend only'}
							</span>
							<span>{formatSubmittedAt(assignment.submission.submittedAt)}</span>
							<span>
								{assignment.review?.status === 'submitted'
									? 'Review submitted'
									: assignment.review?.status === 'draft'
										? 'Draft saved'
										: 'Not started'}
							</span>
						</div>
						<a
							href={resolve('/judge/submissions/[id]', { id: assignment.submission.id })}
							class="btn btn-secondary mt-4 w-full"
						>
							{assignment.review?.status === 'submitted'
								? 'View review'
								: assignment.review?.status === 'draft'
									? 'Continue review'
									: 'Start review'}
							<ArrowRight size={12} aria-hidden="true" />
						</a>
					</div>
				{/each}
			</div>
			<div class="hidden overflow-x-auto md:block">
				<table class="data-table min-w-[760px]">
					<thead>
						<tr>
							<th>Team / project</th>
							<th>Type</th>
							<th>Submitted</th>
							<th>Your review</th>
							<th class="text-right">Action</th>
						</tr>
					</thead>
					<tbody>
						{#each assignments as assignment (assignment.submission.id)}
							<tr>
								<td>
									<p class="font-semibold text-ink">{assignment.team?.name ?? 'Unknown team'}</p>
									<p class="mt-1 max-w-[360px] truncate text-xs text-muted">
										{assignment.submission.about}
									</p>
								</td>
								<td>
									<span class="text-xs text-muted">
										{assignment.submission.projectType === 'full-stack'
											? 'Full-stack'
											: 'Frontend only'}
									</span>
								</td>
								<td>
									<span class="text-xs text-muted">
										{formatSubmittedAt(assignment.submission.submittedAt)}
									</span>
								</td>
								<td>
									{#if assignment.review?.status === 'submitted'}
										<span class="inline-flex items-center gap-2 text-xs text-success">
											<Check size={13} aria-hidden="true" /> Submitted
										</span>
									{:else if assignment.review?.status === 'draft'}
										<span class="inline-flex items-center gap-2 text-xs text-warning">
											<Clock3 size={13} aria-hidden="true" /> Draft saved
										</span>
									{:else}
										<span class="inline-flex items-center gap-2 text-xs text-muted">
											<CircleDashed size={13} aria-hidden="true" /> Not started
										</span>
									{/if}
								</td>
								<td class="text-right">
									<a
										href={resolve('/judge/submissions/[id]', { id: assignment.submission.id })}
										class="text-action text-accent"
									>
										{assignment.review?.status === 'submitted'
											? 'View review'
											: assignment.review?.status === 'draft'
												? 'Continue review'
												: 'Start review'}
										<ArrowRight size={12} aria-hidden="true" />
									</a>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<div class="px-5 py-12 text-center">
				<p class="text-ink">No submissions are available for review yet.</p>
				<p class="mt-2 text-sm text-muted">
					The organiser will open judging after projects are submitted.
				</p>
			</div>
		{/if}
	</div>
</section>
