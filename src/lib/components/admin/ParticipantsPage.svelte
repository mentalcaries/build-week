<script lang="ts">
	import { Search, Users } from '@lucide/svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import type { ParticipantProfile } from '#lib/types.js';

	let { profiles, showResults = true }: { profiles: ParticipantProfile[]; showResults?: boolean } =
		$props();
	let query = $state('');
	const filtered = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return profiles;
		return profiles.filter(
			(profile) => profile.name.toLowerCase().includes(needle) || profile.email.includes(needle)
		);
	});
	const multiEvent = $derived(profiles.filter((profile) => profile.events.length > 1).length);
	const submissions = $derived(
		profiles.reduce(
			(total, profile) =>
				total + profile.events.filter((entry) => entry.status === 'submitted').length,
			0
		)
	);
</script>

<svelte:head>
	<title>Participants — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6">
		<p class="machine-label mb-2">organiser.console / participants</p>
		<h1 class="page-title text-ink">
			participants<span class="text-accent"><BlinkingCursor /></span>
		</h1>
		<p class="mt-3 max-w-[700px] text-[14px] leading-relaxed text-muted">
			Find people who have registered for Build Week and see which events and teams they joined.
		</p>
	</div>

	<div class="mb-5 grid gap-4 sm:grid-cols-3">
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Participants</p>
			<p class="font-mono text-2xl text-ink">{profiles.length}</p>
		</div>
		<div class="panel px-4 py-4">
			<p class="machine-label mb-1">Returning</p>
			<p class="font-mono text-2xl text-ink">{multiEvent}</p>
		</div>
		{#if showResults}
			<div class="panel px-4 py-4">
				<p class="machine-label mb-1">Project entries</p>
				<p class="font-mono text-2xl text-ink">{submissions}</p>
			</div>
		{/if}
	</div>

	<div class="panel mb-5 px-4 py-3">
		<label class="field-label" for="participant-search">Find a participant</label>
		<div class="relative mt-1">
			<Search
				size={14}
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
				aria-hidden="true"
			/>
			<input
				id="participant-search"
				class="input pl-9"
				type="search"
				placeholder="Search by name or email"
				bind:value={query}
			/>
		</div>
	</div>

	{#if !filtered.length}
		<div class="panel px-6 py-10 text-center">
			<Users size={22} class="mx-auto text-muted" aria-hidden="true" />
			<p class="mt-3 text-sm text-muted">
				{profiles.length ? 'No participants match this search.' : 'No participants yet.'}
			</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each filtered as profile (profile.email)}
				<details class="panel group">
					<summary
						class="flex cursor-pointer flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0">
							<p class="font-medium text-ink">{profile.name}</p>
							<p class="truncate text-[12px] text-muted">{profile.email}</p>
						</div>
						<div class="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 text-[12px]">
							<span class="text-muted">
								{profile.events.length} event{profile.events.length === 1 ? '' : 's'}
							</span>
							<span class="text-muted">
								{profile.events[0]?.eventName ?? 'No events'}
							</span>
							{#if profile.events.some((entry) => entry.awards.length)}
								<span class="text-accent">Awarded</span>
							{/if}
						</div>
					</summary>
					<div class="border-t border-line px-4 py-4">
						<div class="overflow-x-auto">
							<table class="data-table min-w-[720px]">
								<thead>
									<tr>
										<th>Event</th>
										<th>Team</th>
										{#if showResults}<th>Project</th>{/if}
										<th>Participation</th>
										{#if showResults}<th>Recognition</th>{/if}
									</tr>
								</thead>
								<tbody>
									{#each profile.events as entry (entry.eventId)}
										<tr>
											<td>
												<p class="text-ink">{entry.eventName}</p>
												<p class="mt-1 text-[11px] text-muted">{entry.eventDates}</p>
											</td>
											<td>{entry.teamName ?? 'Unassigned'}</td>
											{#if showResults}<td>{entry.projectName ?? '—'}</td>{/if}
											<td>
												<span
													class="text-[11px] tracking-[0.05em] uppercase {entry.status ===
													'submitted'
														? 'text-accent'
														: entry.status === 'teamed'
															? 'text-success'
															: 'text-muted'}"
												>
													{entry.status}
												</span>
											</td>
											{#if showResults}
												<td>{entry.awards.length ? entry.awards.join(' + ') : '—'}</td>
											{/if}
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					</div>
				</details>
			{/each}
		</div>
	{/if}
</section>
