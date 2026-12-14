<script lang="ts">
	import { ArrowLeft, ExternalLink, Mail, Trophy } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatEventDate, formatSubmittedAt } from '#lib/utils/format.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const workspace = $derived(buildWeek.events.find((entry) => entry.id === params.id));
	const release = $derived(workspace?.resultRelease ?? null);
	const winners = $derived(
		release?.entries.filter((entry) =>
			entry.awards.some((award) => award.kind !== 'participation')
		) ?? []
	);
	let feedback = $state('');
	let feedbackTone = $state<'success' | 'danger'>('success');

	function resultLink(teamId: string) {
		return workspace?.resultAccessLinks.find((link) => link.teamId === teamId) ?? null;
	}

	function members(teamId: string) {
		return workspace?.registrants.filter((entry) => entry.teamId === teamId) ?? [];
	}

	function resend(teamId: string) {
		if (!workspace) return;
		const result = buildWeek.sendResultsEmail(teamId, workspace.id);
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? (result.ok ? 'Results email recorded.' : 'Could not resend.');
	}
</script>

<svelte:head>
	<title>{workspace?.event.name ?? 'Event archive'} — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<a href={resolve('/admin/events')} class="text-action mb-6">
		<ArrowLeft size={12} aria-hidden="true" /> Back to events
	</a>

	{#if !workspace}
		<div class="panel px-6 py-12 text-center">
			<p class="machine-label mb-3 text-secondary">event.not_found</p>
			<h1 class="font-display text-3xl font-semibold text-ink">This event does not exist</h1>
			<a href={resolve('/admin/events')} class="btn btn-secondary mt-5">Return to events</a>
		</div>
	{:else}
		<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="machine-label mb-2">organiser.console / events / archive</p>
				<h1 class="page-title text-ink">
					{workspace.event.name}<span class="text-accent"><BlinkingCursor /></span>
				</h1>
				<p class="mt-3 text-[14px] text-muted">
					{formatEventDate(workspace.event.buildStart, workspace.event.timezone)} –
					{formatEventDate(workspace.event.buildEnd, workspace.event.timezone)}
					{#if workspace.completedAt}
						· completed {formatSubmittedAt(workspace.completedAt)}
					{/if}
				</p>
			</div>
			<span
				class="inline-flex items-center border border-success-border bg-success-surface px-3 py-2 text-[11px] tracking-[0.08em] text-success uppercase"
			>
				Read-only archive
			</span>
		</div>

		{#if feedback}
			<div class="mb-5" aria-live="polite"><Notice tone={feedbackTone}>{feedback}</Notice></div>
		{/if}

		<div class="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<div class="panel px-4 py-4">
				<p class="machine-label mb-1">Registrants</p>
				<p class="font-mono text-2xl text-ink">{workspace.registrants.length}</p>
			</div>
			<div class="panel px-4 py-4">
				<p class="machine-label mb-1">Teams</p>
				<p class="font-mono text-2xl text-ink">{workspace.teams.length}</p>
			</div>
			<div class="panel px-4 py-4">
				<p class="machine-label mb-1">Projects</p>
				<p class="font-mono text-2xl text-ink">{workspace.submissions.length}</p>
			</div>
			<div class="panel px-4 py-4">
				<p class="machine-label mb-1">Certificates</p>
				<p class="font-mono text-2xl text-ink">
					{workspace.certificates.filter((certificate) => certificate.status === 'issued').length}
				</p>
			</div>
		</div>

		{#if winners.length}
			<div class="panel mb-5">
				<div class="panel-header">
					<span class="machine-label flex items-center gap-2 text-accent">
						<Trophy size={13} aria-hidden="true" /> event.winners
					</span>
					<span class="font-mono text-[11px] text-muted">APPROVED RESULTS</span>
				</div>
				<div class="grid gap-px bg-line md:grid-cols-2">
					{#each winners as entry (entry.submissionId)}
						<div class="bg-surface px-4 py-4">
							<p class="text-[12px] text-accent">
								{entry.awards.map((award) => award.label).join(' + ')}
							</p>
							<p class="mt-1 font-display text-[20px] font-semibold text-ink">
								{entry.projectName}
							</p>
							<p class="mt-1 text-[12px] text-muted">{entry.teamName}</p>
						</div>
					{/each}
				</div>
			</div>
		{/if}

		<div class="panel">
			<div class="panel-header">
				<span class="machine-label text-accent">final.standings</span>
				<span class="font-mono text-[11px] text-muted">SCORES PRESERVED</span>
			</div>
			{#if release}
				<div class="overflow-x-auto">
					<table class="data-table min-w-[860px]">
						<thead>
							<tr>
								<th>Rank</th>
								<th>Team / project</th>
								<th>Members</th>
								<th>Average</th>
								<th>Normalised</th>
								<th>Recognition</th>
								<th>Results</th>
							</tr>
						</thead>
						<tbody>
							{#each release.entries as entry (entry.submissionId)}
								{@const link = resultLink(entry.teamId)}
								<tr>
									<td class="font-mono text-accent">{String(entry.rank).padStart(2, '0')}</td>
									<td>
										<p class="text-ink">{entry.teamName}</p>
										<p class="mt-1 text-[11px] text-muted">{entry.projectName}</p>
										<p class="mt-1 text-[11px] text-muted">
											{entry.projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'}
										</p>
									</td>
									<td class="text-[12px] text-muted">
										{members(entry.teamId)
											.map((member) => member.name)
											.join(', ') || '—'}
									</td>
									<td class="font-mono text-ink">{entry.averageScore.toFixed(2)}</td>
									<td class="font-mono text-ink">{entry.normalizedScore.toFixed(2)}</td>
									<td class="text-[11px] text-muted">
										{entry.awards.length
											? entry.awards.map((award) => award.label).join(' + ')
											: 'Participation'}
									</td>
									<td>
										<div class="flex flex-col gap-2 text-[12px]">
											{#if link}
												<a
													href={resolve('/(site)/results/[token]', { token: link.token })}
													target="_blank"
													rel="noreferrer"
													class="text-action text-accent"
												>
													<ExternalLink size={11} aria-hidden="true" /> Open results
												</a>
											{/if}
											<button
												type="button"
												class="text-action text-accent"
												onclick={() => resend(entry.teamId)}
											>
												<Mail size={11} aria-hidden="true" /> Resend email
											</button>
										</div>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p class="px-5 py-8 text-sm text-muted">This event has no approved results.</p>
			{/if}
		</div>

		<div
			class="mt-5 border border-line bg-surface px-4 py-3 text-[12px] leading-relaxed text-muted"
		>
			Final scores are visible to organisers in this archive. The public winners page shows only
			approved winners and does not include scores or feedback.
		</div>
	{/if}
</section>
