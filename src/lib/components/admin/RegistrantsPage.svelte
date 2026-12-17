<script lang="ts">
	import { ArrowRight, MessageSquare, Search, Trash2, UserRoundPlus, X } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import type { RosterManagement } from '#lib/services/management.js';
	import { isTeamChangesLocked } from '#lib/utils/roster.js';
	import type { Registrant } from '#lib/types.js';

	let { buildWeek, showMessages = true }: { buildWeek: RosterManagement; showMessages?: boolean } =
		$props();
	let search = $state('');
	let filter = $state<'all' | 'solo' | 'with-team'>('all');
	let selectedId = $state<string | null>(null);
	let selectedTeam = $state('');
	let feedback = $state('');
	let feedbackTone = $state<'success' | 'danger'>('success');
	let removeConfirm = $state(false);
	let unassignConfirm = $state(false);
	const rosterLocked = $derived(isTeamChangesLocked(buildWeek.event));

	onMount(() => {
		const requestedFilter = page.url.searchParams.get('filter');
		if (requestedFilter === 'solo' || requestedFilter === 'with-team') {
			filter = requestedFilter;
		}
	});

	const totalSolo = $derived(
		buildWeek.registrants.filter((registrant) => !registrant.teamId).length
	);
	const totalWithTeam = $derived(
		buildWeek.registrants.filter((registrant) => Boolean(registrant.teamId)).length
	);

	const filtered = $derived.by(() => {
		const query = search.trim().toLowerCase();
		return buildWeek.registrants.filter((registrant) => {
			const team = buildWeek.teams.find((entry) => entry.id === registrant.teamId);
			const matchesFilter =
				filter === 'all' ||
				(filter === 'solo' && !registrant.teamId) ||
				(filter === 'with-team' && Boolean(registrant.teamId));
			const matchesSearch =
				!query ||
				registrant.name.toLowerCase().includes(query) ||
				registrant.email.toLowerCase().includes(query) ||
				team?.name.toLowerCase().includes(query);
			return matchesFilter && matchesSearch;
		});
	});

	const selected = $derived(
		selectedId
			? buildWeek.registrants.find((registrant) => registrant.id === selectedId)
			: undefined
	);
	const selectedMembership = $derived(
		selected?.teamId ? buildWeek.teams.find((team) => team.id === selected.teamId) : undefined
	);

	function selectRegistrant(registrant: Registrant) {
		selectedId = registrant.id;
		selectedTeam = '';
		feedback = '';
	}

	async function assign() {
		if (!selected || !selectedTeam) return;
		const result = await buildWeek.assignRegistrant(selected.id, selectedTeam);
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? '';
	}

	async function unassign() {
		if (!selected) return;
		const result = await buildWeek.unassignRegistrant(selected.id);
		unassignConfirm = false;
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? '';
	}

	async function remove() {
		if (!selected) return;
		const result = await buildWeek.removeRegistrant(selected.id);
		removeConfirm = false;
		if (result.ok) selectedId = null;
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? '';
	}
</script>

<svelte:head>
	<title>Registrants — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / registrants</p>
			<h1 class="page-title text-ink">
				people.list<span class="text-accent"><BlinkingCursor /></span>
			</h1>
			<p class="mt-3 max-w-[650px] text-[14px] leading-relaxed text-muted">
				Manage entries. Place solo builders into teams. Keep everyone in the loop.
			</p>
		</div>
		<div class="grid grid-cols-3 gap-px border border-line bg-line text-center">
			<div class="bg-surface px-4 py-2.5">
				<p class="text-[15px] text-ink">{buildWeek.registrants.length}</p>
				<p class="text-[11px] tracking-[0.08em] text-muted uppercase">Entries</p>
			</div>
			<div class="bg-surface px-4 py-2.5">
				<p class="text-[15px] text-accent">{totalSolo}</p>
				<p class="text-[11px] tracking-[0.08em] text-muted uppercase">Matching</p>
			</div>
			<div class="bg-surface px-4 py-2.5">
				<p class="text-[15px] text-ink">{totalWithTeam}</p>
				<p class="text-[11px] tracking-[0.08em] text-muted uppercase">With team</p>
			</div>
		</div>
	</div>

	{#if feedback}
		<div class="mb-5" aria-live="polite">
			<Notice tone={feedbackTone}>{feedback}</Notice>
		</div>
	{/if}

	<div class="panel">
		<div
			class="flex flex-col gap-3 border-b border-line bg-bar px-4 py-3 lg:flex-row lg:items-center lg:justify-between"
		>
			<label class="relative block w-full max-w-[390px]">
				<span class="sr-only">Search registrants</span>
				<Search
					class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
					size={13}
					aria-hidden="true"
				/>
				<input
					class="input min-h-9 py-2 pl-9 text-[13px]"
					bind:value={search}
					type="search"
					placeholder="Search name, email or team…"
				/>
			</label>

			<div
				class="no-scrollbar flex overflow-x-auto border border-line bg-canvas"
				role="group"
				aria-label="Filter registrants"
			>
				{#each [['all', 'All entries'], ['solo', 'Team matching'], ['with-team', 'With a team']] as [value, label] (value)}
					<button
						type="button"
						class="min-h-9 shrink-0 border-r border-line px-3 text-[12px] transition-colors last:border-r-0 {filter ===
						value
							? 'bg-selected text-accent'
							: 'text-muted hover:text-ink'}"
						onclick={() => (filter = value as typeof filter)}
					>
						{label}
					</button>
				{/each}
			</div>
		</div>

		<div class="divide-y divide-line md:hidden">
			{#each filtered as registrant (registrant.id)}
				{@const team = buildWeek.teams.find((entry) => entry.id === registrant.teamId)}
				<div class="px-4 py-4">
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<p class="font-medium text-ink">{registrant.name}</p>
							<p class="mt-1 truncate text-xs text-muted">{registrant.email}</p>
						</div>
						<span class="shrink-0 text-xs text-muted">
							{team ? 'With a team' : 'Team matching'}
						</span>
					</div>
					<div class="mt-3 flex items-center justify-between gap-3">
						<span class="text-sm {team ? 'text-ink' : 'text-secondary'}">
							{team?.name ?? 'Unassigned'}
						</span>
						<button
							type="button"
							class="btn btn-secondary"
							onclick={() => selectRegistrant(registrant)}
						>
							{team ? 'Manage' : 'Assign team'}
							<ArrowRight size={11} aria-hidden="true" />
						</button>
					</div>
				</div>
			{:else}
				<p class="px-4 py-8 text-center text-sm text-muted">No registrations match this search.</p>
			{/each}
		</div>

		<div class="hidden overflow-x-auto md:block">
			<table class="data-table min-w-[720px]">
				<thead>
					<tr>
						<th>Name / email</th>
						<th>Entry</th>
						<th>Team</th>
						<th class="text-right">Action</th>
					</tr>
				</thead>
				<tbody>
					{#each filtered as registrant (registrant.id)}
						{@const team = buildWeek.teams.find((entry) => entry.id === registrant.teamId)}
						<tr class:bg-selected={selectedId === registrant.id}>
							<td>
								<p class="font-medium text-ink">{registrant.name}</p>
								<p class="mt-0.5 text-[12px] text-muted">{registrant.email}</p>
							</td>
							<td>
								<span class="inline-flex items-center gap-1.5 text-[12px] text-muted">
									<span
										class:status-dot={Boolean(team)}
										class:status-ring={!team}
										class:text-accent={Boolean(team)}
										aria-hidden="true"
									></span>
									{team ? 'With a team' : 'Team matching'}
								</span>
							</td>
							<td>
								{#if team}
									<a
										href={resolve('/admin/teams/[id]', { id: team.id })}
										class="text-action text-ink"
									>
										{team.name}
									</a>
								{:else}
									<span class="text-secondary">Unassigned</span>
								{/if}
							</td>
							<td class="text-right">
								<button
									type="button"
									class="text-action justify-end text-accent"
									onclick={() => selectRegistrant(registrant)}
								>
									{team ? 'Manage' : 'Assign team'}
									<ArrowRight size={11} aria-hidden="true" />
								</button>
							</td>
						</tr>
					{:else}
						<tr>
							<td colspan="4" class="py-10 text-center text-muted">
								No registrations match this search.
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<div class="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
		{#if selected}
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">[ assign_team ]</span>
					<button
						type="button"
						class="text-muted hover:text-ink"
						onclick={() => (selectedId = null)}
						aria-label="Close registrant details"
					>
						<X size={14} aria-hidden="true" />
					</button>
				</div>
				<div class="px-5 py-5">
					<div class="flex items-start justify-between gap-4">
						<div>
							<p class="text-[15px] font-medium text-ink">{selected.name}</p>
							<p class="mt-1 text-[12px] text-muted">{selected.email}</p>
						</div>
						<span class="border border-line px-2 py-1 text-xs text-muted">
							{selectedMembership ? 'WITH TEAM' : 'TEAM MATCHING'}
						</span>
					</div>

					<div class="mt-5">
						<label class="field-label" for="assigned-team">Select team</label>
						<select
							id="assigned-team"
							class="select"
							bind:value={selectedTeam}
							disabled={rosterLocked}
						>
							<option value="">Select a team…</option>
							{#each buildWeek.teams as team (team.id)}
								{@const count = buildWeek.registrants.filter(
									(entry) => entry.teamId === team.id
								).length}
								<option value={team.id} disabled={count >= team.maxMembers}>
									{team.name} — {count}/{team.maxMembers}
								</option>
							{/each}
						</select>
						<p class="field-help">
							Arrange team changes directly with participants. Roster changes lock 24 hours before
							kickoff.
						</p>
					</div>

					<div
						class="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between"
					>
						<div class="flex flex-wrap gap-3">
							{#if selectedMembership}
								<button
									type="button"
									class="inline-flex items-center gap-1.5 text-sm text-muted hover:text-danger"
									onclick={() => (unassignConfirm = true)}
									disabled={rosterLocked}
								>
									Remove from team
								</button>
							{/if}
							<button
								type="button"
								class="inline-flex items-center gap-1.5 text-sm text-muted hover:text-danger"
								onclick={() => (removeConfirm = true)}
								disabled={rosterLocked}
							>
								<Trash2 size={12} aria-hidden="true" /> Remove registration
							</button>
						</div>
						<div class="flex flex-wrap gap-2">
							{#if showMessages}<a
									href={resolve(`/admin/messages?to=${encodeURIComponent(selected.email)}`)}
									class="btn btn-secondary"
								>
									<MessageSquare size={12} aria-hidden="true" /> Email
								</a>{/if}
							<button
								type="button"
								class="btn btn-primary"
								onclick={assign}
								disabled={!selectedTeam || rosterLocked}
							>
								{selectedMembership ? 'Move to team' : 'Assign to team'}
								<ArrowRight size={12} aria-hidden="true" />
							</button>
						</div>
					</div>
				</div>
			</div>
		{:else}
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label">[ registrant ]</span>
				</div>
				<div class="flex min-h-[220px] flex-col items-center justify-center px-6 py-8 text-center">
					<UserRoundPlus size={22} strokeWidth={1.4} class="mb-3 text-muted" aria-hidden="true" />
					<p class="text-[14px] text-ink">Select an entry to manage it</p>
					<p class="mt-2 max-w-[310px] text-[12px] leading-relaxed text-muted">
						Assign solo builders to a team or remove a registration.
					</p>
				</div>
			</div>
		{/if}

		<div class="panel">
			<div class="panel-header">
				<span class="machine-label text-accent">[ team roster ]</span>
				<span class="text-[11px] text-muted">{buildWeek.teams.length} TEAMS</span>
			</div>
			<div>
				{#each buildWeek.teams as team (team.id)}
					{@const members = buildWeek.registrants.filter(
						(registrant) => registrant.teamId === team.id
					)}
					<a
						href={resolve('/admin/teams/[id]', { id: team.id })}
						class="flex items-center justify-between gap-4 border-b border-line px-4 py-3.5 transition-colors last:border-b-0 hover:bg-canvas"
					>
						<div>
							<p class="text-[14px] text-ink">{team.name}</p>
							<p class="mt-0.5 text-[11px] text-muted">{team.code}</p>
						</div>
						<div class="flex items-center gap-3 text-[12px] text-muted">
							<span>{members.length} {members.length === 1 ? 'member' : 'members'}</span>
							<ArrowRight size={12} class="text-accent" aria-hidden="true" />
						</div>
					</a>
				{/each}
			</div>
		</div>
	</div>
</section>

<Modal open={unassignConfirm} title="Remove from team?" onclose={() => (unassignConfirm = false)}>
	<p>
		Return <span class="text-ink">{selected?.name}</span> to the team-matching pool. Their registration
		remains active.
	</p>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (unassignConfirm = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={unassign}>Remove from team</button>
	{/snippet}
</Modal>

<Modal
	open={removeConfirm}
	title="Remove this registration?"
	onclose={() => (removeConfirm = false)}
>
	<p>
		Remove <span class="text-ink">{selected?.name}</span> from the event entirely? Their team assignment
		and participant access will also be cleared.
	</p>
	<p class="mt-3 text-sm text-secondary">
		The participant won’t receive an email about this change.
	</p>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (removeConfirm = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={remove}>Remove registration</button>
	{/snippet}
</Modal>
