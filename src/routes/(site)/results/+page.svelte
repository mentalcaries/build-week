<script lang="ts">
	import { ArrowLeft, Check, MessageSquareQuote } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { PROJECT_CAPS } from '#lib/judging/rubric.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';

	let sessionReady = $state(false);
	let hasSession = $state(false);
	let teamId = $state('');
	let memberName = $state('');

	onMount(() => {
		const access = buildWeek.demoAccess;
		if (!access) {
			sessionReady = true;
			return;
		}
		teamId = access.teamId ?? '';
		memberName = access.name;
		hasSession = true;
		sessionReady = true;
	});

	const team = $derived(teamId ? buildWeek.teams.find((entry) => entry.id === teamId) : undefined);
	const submission = $derived(
		teamId ? buildWeek.submissions.find((entry) => entry.teamId === teamId) : undefined
	);
	const result = $derived(
		teamId ? buildWeek.resultRelease?.entries.find((entry) => entry.teamId === teamId) : undefined
	);
</script>

<svelte:head>
	<title>Results and feedback — Build Week</title>
</svelte:head>

<section class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)/register')} class="text-action mb-7">
		<ArrowLeft size={12} aria-hidden="true" /> Back to Build Week
	</a>

	{#if !sessionReady}
		<div class="panel px-5 py-10 text-sm text-muted">Restoring your team results…</div>
	{:else if !hasSession}
		<div class="panel mx-auto max-w-[720px] px-6 py-10">
			<p class="machine-label mb-3 text-warning">results.access</p>
			<h1 class="page-title text-ink">Open your private team link_</h1>
			<p class="mt-4 leading-relaxed text-muted">
				Team results are shared through a reusable private link emailed to every member after
				release. Open the link from your inbox, or request a fresh submission link to restore this
				prototype session.
			</p>
			<div class="mt-6 flex flex-col gap-2 sm:flex-row">
				<a href={resolve('/(site)/access')} class="btn btn-primary">Request a link</a>
				<a href={resolve('/(site)/register')} class="btn btn-secondary">Return to Build Week</a>
			</div>
		</div>
	{:else if !team}
		<div class="panel px-6 py-10 text-center">
			<h1 class="page-title text-ink">No team assigned_</h1>
			<p class="mt-3 text-muted">
				Results become available once the organiser assigns you to a team.
			</p>
			<a href={resolve('/(site)/access')} class="btn btn-secondary mt-5">Request another link</a>
		</div>
	{:else}
		<div
			class="grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(480px,1.2fr)] lg:gap-14"
		>
			<aside class="lg:sticky lg:top-8">
				<p class="machine-label mb-4 text-accent">
					Build Week / {buildWeek.resultRelease ? 'released results' : 'results pending'}
				</p>
				<h1 class="display-title text-ink">Your<br />results<BlinkingCursor /></h1>
				<p class="mt-5 max-w-[420px] leading-relaxed text-muted">
					{#if buildWeek.resultRelease}
						{memberName}, these results were released for <span class="text-ink">{team.name}</span>.
						Feedback is anonymised and shared with the whole team.
					{:else}
						{memberName}, results for <span class="text-ink">{team.name}</span> are still being finalised.
						Written feedback will be shared after release.
					{/if}
				</p>
				<div class="mt-6 border border-line bg-surface px-4 py-4 text-sm">
					<p class="machine-label mb-1">Team</p>
					<p class="text-ink">{team.name}</p>
					<p class="mt-3 font-mono text-xs text-muted">{team.code}</p>
				</div>
			</aside>

			<div class="space-y-5">
				{#if !buildWeek.resultRelease}
					<div class="panel px-5 py-8">
						<p class="machine-label mb-2 text-warning">results.pending</p>
						<h2 class="section-title text-ink">Results are not released yet</h2>
						<p class="mt-3 text-sm leading-relaxed text-muted">
							The organiser is still collecting independent judge reviews. A feedback email is
							recorded when final results are released; this prototype does not deliver email.
						</p>
						<div class="mt-5">
							<Notice tone="info">
								Judges do not see each other’s scores while reviewing. Results are released only
								after all required reviews are complete.
							</Notice>
						</div>
					</div>
				{:else if !result}
					<div class="panel px-5 py-8">
						<h2 class="section-title text-ink">No released result for this team</h2>
						<p class="mt-3 text-sm leading-relaxed text-muted">
							Contact the organiser if you believe this is incorrect.
						</p>
					</div>
				{:else}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label text-success">result.released</span>
							<span class="text-xs text-muted">
								{formatSubmittedAt(buildWeek.resultRelease.releasedAt)}
							</span>
						</div>
						<div class="px-5 py-6">
							<div class="flex flex-wrap items-start justify-between gap-4">
								<div class="flex items-start gap-4">
									<div
										class="flex size-11 shrink-0 items-center justify-center border border-success-border bg-success-surface text-success"
									>
										<Check size={20} aria-hidden="true" />
									</div>
									<div>
										<p class="machine-label mb-1">Final average</p>
										<p class="font-display text-4xl font-bold text-ink">
											{result.averageScore.toFixed(2)}
											<span class="text-lg text-muted">
												/ {PROJECT_CAPS[submission?.projectType ?? 'frontend-only']}
											</span>
										</p>
										<p class="mt-2 text-xs text-muted">
											Average of {result.reviewCount} independent judge scores
										</p>
									</div>
								</div>
								<div class="border border-line px-3 py-2 text-center">
									<p class="machine-label mb-1">Rank</p>
									<p class="font-mono text-xl text-accent">
										{String(result.rank).padStart(2, '0')}
									</p>
								</div>
							</div>
						</div>
					</div>

					<div class="panel">
						<div class="panel-header">
							<span class="machine-label flex items-center gap-2 text-accent">
								<MessageSquareQuote size={13} aria-hidden="true" /> judge.feedback
							</span>
							<span class="text-xs text-muted">ANONYMISED</span>
						</div>
						<div class="space-y-4 px-5 py-5">
							{#each result.feedback as item, index (index)}
								<div class="border-l-2 border-accent/50 pl-4">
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
					</div>

					<div class="flex flex-col gap-2 sm:flex-row">
						{#if submission}
							<a href={resolve('/(site)/submit')} class="btn btn-secondary flex-1">
								View submitted project
							</a>
						{/if}
						<a href={resolve('/(site)/register')} class="btn btn-primary flex-1">Return to event</a>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</section>
