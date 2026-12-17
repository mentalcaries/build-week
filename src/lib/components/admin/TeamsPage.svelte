<script lang="ts">
	import { ArrowRight, GitBranch, Plus, Search, Users } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import type { RosterManagement } from '#lib/services/management.js';
	import { isTeamChangesLocked, teamChangesLockAt } from '#lib/utils/roster.js';
	import { formatEventDateTime } from '#lib/utils/format.js';

	let search = $state('');
	let createOpen = $state(false);
	let teamName = $state('');
	let error = $state('');
	let feedback = $state('');

	let { buildWeek }: { buildWeek: RosterManagement } = $props();
	let saving = $state(false);
	const teamChangesLocked = $derived(isTeamChangesLocked(buildWeek.event));
	const lockAt = $derived(teamChangesLockAt(buildWeek.event));

	const filteredTeams = $derived.by(() => {
		const query = search.trim().toLowerCase();
		if (!query) return buildWeek.teams;
		return buildWeek.teams.filter(
			(team) =>
				team.name.toLowerCase().includes(query) ||
				team.code.toLowerCase().includes(query) ||
				buildWeek.registrants.some(
					(registrant) =>
						registrant.teamId === team.id &&
						(registrant.name.toLowerCase().includes(query) ||
							registrant.email.toLowerCase().includes(query))
				)
		);
	});

	const soloCount = $derived(
		buildWeek.registrants.filter((registrant) => !registrant.teamId).length
	);

	async function create(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		error = '';
		saving = true;
		const result = await Promise.resolve(buildWeek.createTeam(teamName, 'organiser')).finally(
			() => {
				saving = false;
			}
		);
		if (!result.ok) {
			error = result.errors?.name ?? result.message ?? 'The team could not be created.';
			return;
		}
		feedback = `${teamName.trim()} created. Assign registered participants from the team page.`;
		teamName = '';
		createOpen = false;
	}
</script>

<svelte:head>
	<title>Teams — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / teams</p>
			<h1 class="page-title text-ink">
				team.roster<span class="text-accent"><BlinkingCursor /></span>
			</h1>
			<p class="mt-3 max-w-[650px] text-[14px] leading-relaxed text-muted">
				Create teams, review membership, and check which teams have submitted a project.
			</p>
		</div>
		<button
			type="button"
			class="btn btn-primary"
			onclick={() => (createOpen = true)}
			disabled={teamChangesLocked}
		>
			<Plus size={14} aria-hidden="true" /> Create team
		</button>
	</div>

	{#if feedback}
		<div class="mb-5" aria-live="polite"><Notice tone="success">{feedback}</Notice></div>
	{/if}

	{#if teamChangesLocked}
		<div class="mb-5">
			<Notice tone="warning" title="Team changes are locked">
				Rosters closed 24 hours before kickoff. Team members can no longer be added or removed.
			</Notice>
		</div>
	{:else if lockAt}
		<div class="mb-5 border-l-2 border-line-strong pl-3 text-sm text-muted">
			Roster changes lock {formatEventDateTime(lockAt.toISOString(), buildWeek.event.timezone)}
			{buildWeek.event.timezone} (24 hours before kickoff).
		</div>
	{/if}

	<div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<label class="relative block w-full max-w-[390px]">
			<span class="sr-only">Search teams</span>
			<Search
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
				size={13}
				aria-hidden="true"
			/>
			<input
				class="input min-h-10 py-2 pl-9 text-[13px]"
				bind:value={search}
				type="search"
				placeholder="Search team, code or member…"
			/>
		</label>
		<p class="text-[12px] text-muted">
			{filteredTeams.length} of {buildWeek.teams.length} teams
		</p>
	</div>

	<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
		{#each filteredTeams as team, index (team.id)}
			{@const members = buildWeek.registrants.filter((registrant) => registrant.teamId === team.id)}
			{@const submission = buildWeek.submissions.find((entry) => entry.teamId === team.id)}
			{@const ready = members.length >= 2 && members.length <= team.maxMembers}
			<a
				href={resolve('/admin/teams/[id]', { id: team.id })}
				class="group panel flex min-h-[230px] flex-col justify-between p-5 transition-colors hover:border-accent"
			>
				<div>
					<div class="flex items-start justify-between gap-4">
						<span class="machine-label text-secondary">
							{String(index + 1).padStart(2, '0')} / team
						</span>
						<span
							class="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] uppercase {submission
								? 'text-accent'
								: ready
									? 'text-success'
									: 'text-warning'}"
						>
							<span
								class:status-dot={Boolean(submission) || ready}
								class:status-ring={!submission && !ready}
								aria-hidden="true"
							></span>
							{submission ? 'Submitted' : ready ? 'Ready' : 'Forming'}
						</span>
					</div>
					<h2 class="mt-5 font-display text-[26px] font-semibold text-ink group-hover:text-accent">
						{team.name}
					</h2>
					<p class="mt-1 font-mono text-[11px] text-muted">{team.code}</p>
					<div class="mt-3 flex flex-wrap gap-2">
						<span class="border border-line px-2 py-1 text-[11px] text-muted">
							{team.origin === 'organiser' ? 'Organiser-created' : 'Self-organised'}
						</span>
					</div>
				</div>

				<div class="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
					<div class="flex items-center gap-2 text-sm text-muted">
						<Users size={13} aria-hidden="true" />
						{members.length} / {team.maxMembers}
					</div>
					<div class="flex items-center gap-3">
						{#if submission}<span class="font-mono text-[10px] text-accent">LOCKED</span>{/if}
						<ArrowRight
							size={14}
							class="text-accent transition-transform group-hover:translate-x-0.5"
							aria-hidden="true"
						/>
					</div>
				</div>
			</a>
		{:else}
			<div class="panel col-span-full px-6 py-10 text-center text-[14px] text-muted">
				No teams match this search.
			</div>
		{/each}

		<div class="border border-dashed border-line bg-surface/40 p-5">
			<p class="machine-label text-secondary">unassigned.builders</p>
			<p class="mt-4 font-display text-[34px] font-semibold text-ink">{soloCount}</p>
			<p class="mt-2 text-[12px] leading-relaxed text-muted">
				Solo registrants waiting to be placed. Create a team or assign them to an existing roster.
			</p>
			<a href={resolve('/admin/registrants?filter=solo')} class="text-action mt-4 text-accent">
				Manage solo entries <ArrowRight size={11} aria-hidden="true" />
			</a>
		</div>
	</div>

	<div class="mt-5 border border-line bg-surface px-4 py-3">
		<div class="flex items-start gap-3">
			<GitBranch class="mt-0.5 shrink-0 text-muted" size={14} aria-hidden="true" />
			<p class="text-[12px] leading-relaxed text-muted">
				Organisers arrange team changes directly with participants and update the roster here.
			</p>
		</div>
	</div>
</section>

<Modal open={createOpen} title="Create a team" onclose={() => (createOpen = false)}>
	<form id="create-team-form" onsubmit={create} novalidate>
		<label class="field-label" for="new-team-name">Team name *</label>
		<input
			id="new-team-name"
			class="input"
			class:is-invalid={error}
			bind:value={teamName}
			type="text"
			placeholder="New team"
			aria-invalid={Boolean(error)}
		/>
		{#if error}
			<p class="field-error" role="alert">{error}</p>
		{:else}
			<p class="field-help">A stable team code is generated from this name.</p>
		{/if}
	</form>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (createOpen = false)}>
			Cancel
		</button>
		<button type="submit" form="create-team-form" class="btn btn-primary" disabled={saving}>
			Create team
		</button>
	{/snippet}
</Modal>
