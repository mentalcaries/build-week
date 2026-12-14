<script lang="ts">
	import { ArrowUpRight, Trophy } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatEventDate } from '#lib/utils/format.js';

	const events = $derived.by(() => buildWeek.publicWinnerEvents());
</script>

<svelte:head>
	<title>Past winners — Build Week</title>
	<meta
		name="description"
		content="Build Week winners and Audience Choice recipients from each event, approved for public showcase."
	/>
</svelte:head>

<section class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)')} class="text-action mb-8">
		<ArrowUpRight size={12} aria-hidden="true" /> Back to Build Week
	</a>

	<div class="max-w-[820px]">
		<p class="machine-label mb-4 flex items-center gap-2 text-accent">
			<Trophy size={14} stroke-width={1.7} aria-hidden="true" /> public showcase / event archive
		</p>
		<h1 class="display-title text-ink">Past winners<BlinkingCursor /></h1>
		<p class="mt-5 max-w-[640px] leading-relaxed text-muted">
			First place and Audience Choice from each Build Week event, shared with permission from each
			team.
		</p>
	</div>

	{#if !events.length}
		<div class="panel mt-8 max-w-[720px] px-6 py-8">
			<h2 class="section-title text-ink">No public winners yet_</h2>
			<p class="mt-3 text-sm leading-relaxed text-muted">
				Winners appear here after judging is complete, results are approved, and teams consent to a
				public showcase.
			</p>
		</div>
	{:else}
		<div class="mt-10 space-y-10">
			{#each events as event (event.eventId)}
				<section aria-labelledby={`winners-${event.eventId}`}>
					<div
						class="flex flex-col gap-2 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between"
					>
						<div>
							<p class="machine-label mb-2 text-accent">event winners</p>
							<h2 id={`winners-${event.eventId}`} class="section-title text-ink">
								{event.eventName}
							</h2>
						</div>
						<p class="text-sm text-muted">{event.eventDates}</p>
					</div>

					<div class="mt-5 grid gap-5 md:grid-cols-2">
						{#each event.winners as winner (winner.teamId)}
							<article class="panel">
								<div class="panel-header">
									<span class="machine-label text-accent">{winner.labels.join(' + ')}</span>
									<Trophy size={14} class="text-accent" aria-hidden="true" />
								</div>
								<div class="px-5 py-5">
									<h3 class="section-title text-ink">{winner.projectName}</h3>
									<p class="mt-1 text-xs text-muted">{winner.teamName}</p>
									{#if winner.summary}
										<p class="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
											{winner.summary}
										</p>
									{/if}
									<div class="mt-5 space-y-2 border-t border-line pt-4 text-sm">
										<!-- eslint-disable svelte/no-navigation-without-resolve -->
										{#if winner.appUrl}
											<a
												href={winner.appUrl}
												class="text-action text-accent"
												target="_blank"
												rel="noreferrer"
											>
												Live application <ArrowUpRight size={12} aria-hidden="true" />
											</a>
										{/if}
										{#each winner.repositories as repository (repository)}
											<a
												href={repository}
												class="text-action block break-all text-accent"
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
							</article>
						{/each}
					</div>
				</section>
			{/each}
		</div>
	{/if}

	<p class="mt-10 text-xs text-muted">
		Archived events keep their own results as new Build Weeks are announced.
		{#if events[0]}
			Last updated {formatEventDate(events[0].releasedAt, 'UTC')}.
		{/if}
	</p>
</section>
