<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, Plus, Trash2 } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek, isTeamChangesLocked } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const team = $derived(buildWeek.teams.find((entry) => entry.id === params.id));
	const members = $derived(
		buildWeek.registrants.filter((registrant) => registrant.teamId === params.id)
	);
	const captain = $derived(members.find((member) => member.id === team?.captainId) ?? null);
	const submission = $derived(buildWeek.submissions.find((entry) => entry.teamId === params.id));
	const availableSolo = $derived(buildWeek.registrants.filter((registrant) => !registrant.teamId));
	const rosterLocked = $derived(isTeamChangesLocked(buildWeek.event));
	const teamFull = $derived(team ? members.length >= team.maxMembers : false);
	let selectedSolo = $state('');
	let feedback = $state('');
	let feedbackTone = $state<'success' | 'danger'>('success');
	let moveMemberId = $state<string | null>(null);
	let moveTargetTeam = $state('');
	let removeMemberId = $state<string | null>(null);
	const movingMember = $derived(
		buildWeek.registrants.find((entry) => entry.id === moveMemberId) ?? null
	);

	$effect(() => {
		if (!selectedSolo && availableSolo[0]) selectedSolo = availableSolo[0].id;
	});

	function report(result: { ok: boolean; message?: string; errors?: Record<string, string> }) {
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback =
			result.message ??
			Object.values(result.errors ?? {})[0] ??
			(result.ok ? 'Team updated.' : 'The team change failed.');
	}

	function addMember() {
		if (!selectedSolo) return;
		const result = buildWeek.assignRegistrant(selectedSolo, params.id);
		report(result);
		if (result.ok) selectedSolo = '';
	}

	function openMove(memberId: string) {
		moveMemberId = memberId;
		moveTargetTeam = '';
	}

	function moveMember() {
		if (!moveMemberId || !moveTargetTeam) return;
		const result = buildWeek.assignRegistrant(moveMemberId, moveTargetTeam);
		report(result);
		if (result.ok) moveMemberId = null;
	}

	function removeMember() {
		if (!removeMemberId) return;
		const result = buildWeek.unassignRegistrant(removeMemberId);
		report(result);
		removeMemberId = null;
	}

	async function copyCode() {
		if (!team) return;
		try {
			await navigator.clipboard.writeText(team.code);
			feedbackTone = 'success';
			feedback = 'Team code copied to the clipboard.';
		} catch {
			feedbackTone = 'danger';
			feedback = `Copy unavailable. Team code: ${team.code}`;
		}
	}
</script>

<svelte:head>
	<title>{team?.name ?? 'Team'} — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<a href={resolve('/admin/teams')} class="text-action mb-6">
		<ArrowLeft size={12} aria-hidden="true" /> Back to teams
	</a>

	{#if !team}
		<div class="panel px-6 py-12 text-center">
			<p class="machine-label mb-3 text-secondary">team.not_found</p>
			<h1 class="font-display text-3xl font-semibold text-ink">
				This team does not exist<BlinkingCursor />
			</h1>
			<p class="mt-3 text-[14px] text-muted">
				Reset the prototype data or return to the team roster.
			</p>
			<a href={resolve('/admin/teams')} class="btn btn-secondary mt-5">Return to teams</a>
		</div>
	{:else}
		<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="machine-label mb-2">organiser.console / teams / {team.code.toLowerCase()}</p>
				<h1 class="page-title text-ink">
					{team.name}<span class="text-accent"><BlinkingCursor /></span>
				</h1>
				<div class="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
					<span class="font-mono text-xs">{team.code}</span>
					<button type="button" class="text-action" onclick={copyCode}>
						<Copy size={11} aria-hidden="true" /> Copy code
					</button>
					<span class="text-secondary">/</span>
					<span>{members.length} / {team.maxMembers} members</span>
					<span class="text-secondary">/</span>
					<span>{team.origin === 'organiser' ? 'Organiser-created' : 'Self-organised'}</span>
				</div>
			</div>
			<span
				class="inline-flex items-center gap-2 border border-line bg-surface px-3 py-2 text-xs tracking-[0.05em] uppercase {submission
					? 'text-accent'
					: members.length >= 2
						? 'text-success'
						: 'text-warning'}"
			>
				<span
					class:status-dot={Boolean(submission) || members.length >= 2}
					class:status-ring={!submission && members.length < 2}
					aria-hidden="true"
				></span>
				{submission ? 'Submission locked' : members.length >= 2 ? 'Ready' : 'Forming'}
			</span>
		</div>

		{#if feedback}
			<div class="mb-5" aria-live="polite"><Notice tone={feedbackTone}>{feedback}</Notice></div>
		{/if}

		<div class="mb-5 grid gap-4 sm:grid-cols-3">
			<div class="panel px-4 py-3">
				<p class="machine-label mb-1">Captain</p>
				<p class="text-sm text-ink">{captain?.name ?? 'Not assigned'}</p>
			</div>
			<div class="panel px-4 py-3">
				<p class="machine-label mb-1">Origin</p>
				<p class="text-sm text-ink">
					{team.origin === 'organiser' ? 'Organiser-created' : 'Self-organised'}
				</p>
			</div>
			<div class="panel px-4 py-3">
				<p class="machine-label mb-1">Roster</p>
				<p class="text-sm text-ink">
					{rosterLocked ? 'Locked — exception required' : 'Open for team changes'}
				</p>
			</div>
		</div>

		{#if rosterLocked}
			<div class="mb-5">
				<Notice tone="warning" title="Roster locked">
					Team changes close 24 hours before kickoff. Exceptional changes require an organiser
					override and are deferred to the backend API.
				</Notice>
			</div>
		{/if}

		<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
			<div class="space-y-5">
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">team.members</span>
						<span class="font-mono text-[11px] text-muted">{members.length} REGISTERED</span>
					</div>
					<div>
						{#each members as member, index (member.id)}
							<div
								class="flex items-center justify-between gap-4 border-b border-line px-4 py-3.5 last:border-b-0"
							>
								<div class="flex min-w-0 items-center gap-3">
									<span class="font-mono text-[11px] text-muted">
										{String(index + 1).padStart(2, '0')}
									</span>
									<div class="min-w-0">
										<p class="truncate text-[14px] text-ink">{member.name}</p>
										<p class="truncate text-[12px] text-muted">{member.email}</p>
									</div>
								</div>
								<div class="flex shrink-0 flex-col items-end gap-2">
									<span
										class="text-[11px] tracking-[0.06em] uppercase {member.id === team.captainId
											? 'text-accent'
											: 'text-secondary'}"
									>
										{member.id === team.captainId ? 'Captain' : 'Member'}
									</span>
									{#if !rosterLocked && !submission}
										<div class="flex items-center gap-3">
											<button type="button" class="text-action" onclick={() => openMove(member.id)}>
												Move
											</button>
											<button
												type="button"
												class="text-action hover:text-danger"
												onclick={() => (removeMemberId = member.id)}
											>
												<Trash2 size={11} aria-hidden="true" /> Remove
											</button>
										</div>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">[ add registered participant ]</span>
						<span class="font-mono text-[11px] text-muted">
							{members.length} / {team.maxMembers}
						</span>
					</div>
					<div class="px-5 py-5">
						{#if !availableSolo.length}
							<div class="flex items-center gap-3 border border-line bg-canvas px-4 py-4">
								<Check size={16} class="text-success" aria-hidden="true" />
								<p class="text-sm text-muted">Every registered participant has a team.</p>
							</div>
						{:else if submission}
							<Notice tone="warning">Roster changes are locked after a team submits.</Notice>
						{:else if rosterLocked}
							<Notice tone="warning">
								The roster is locked. An organiser exception is required.
							</Notice>
						{:else if teamFull}
							<div class="border border-line bg-canvas px-4 py-4">
								<p class="text-sm text-ink">This team is at its {team.maxMembers}-person limit.</p>
								<p class="mt-2 text-sm text-muted">
									Remove a member or move someone to another team to make room.
								</p>
							</div>
						{:else}
							<label class="field-label" for="solo-select">Registered participant</label>
							<select id="solo-select" class="select" bind:value={selectedSolo}>
								{#each availableSolo as person (person.id)}
									<option value={person.id}>{person.name} — {person.email}</option>
								{/each}
							</select>
							<button type="button" class="btn btn-secondary mt-3 w-full" onclick={addMember}>
								<Plus size={13} aria-hidden="true" /> Add to team
							</button>
						{/if}
						<p class="field-help">
							Arrange team changes directly with participants, then update their membership here.
						</p>
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label">team.summary</span>
					</div>
					<div class="grid grid-cols-2 gap-px bg-line">
						<div class="bg-surface px-4 py-4">
							<p class="machine-label mb-1">Created</p>
							<p class="text-[13px] text-ink">{formatSubmittedAt(team.createdAt)}</p>
						</div>
						<div class="bg-surface px-4 py-4">
							<p class="machine-label mb-1">Members</p>
							<p class="text-[13px] text-ink">{members.length}</p>
						</div>
					</div>
				</div>
			</div>

			<div class="space-y-5">
				{#if submission}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label text-accent">project.submission</span>
							<span class="font-mono text-[11px] text-accent">FINAL / LOCKED</span>
						</div>
						<div class="px-5 py-5">
							<div class="mb-5 flex items-start gap-3">
								<div
									class="flex size-9 shrink-0 items-center justify-center border border-accent bg-selected text-accent"
								>
									<Check size={17} aria-hidden="true" />
								</div>
								<div>
									<p class="text-[14px] font-medium text-ink">Project submitted</p>
									<p class="mt-1 text-[12px] text-muted">
										{formatSubmittedAt(submission.submittedAt)} by {submission.submittedBy}
									</p>
								</div>
							</div>

							<div class="space-y-4 border-t border-line pt-4">
								<div>
									<p class="machine-label mb-1">Project type</p>
									<p class="text-sm text-ink">
										{submission.projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'}
										<span class="text-muted">
											· {submission.projectType === 'full-stack' ? '120' : '110'} point cap
										</span>
									</p>
								</div>
								<div>
									<p class="machine-label mb-1">Application URL</p>
									<a
										class="text-action break-all text-accent"
										href={submission.appUrl}
										target="_blank"
										rel="external noreferrer"
									>
										{submission.appUrl}
										<ExternalLink size={10} aria-hidden="true" />
									</a>
								</div>
								{#if submission.backendUrl}
									<div>
										<p class="machine-label mb-1">Backend URL</p>
										<a
											class="text-action break-all text-accent"
											href={submission.backendUrl}
											target="_blank"
											rel="external noreferrer"
										>
											{submission.backendUrl}
											<ExternalLink size={10} aria-hidden="true" />
										</a>
									</div>
								{/if}
								<div>
									<p class="machine-label mb-1">Repositories</p>
									{#each submission.repositories as repository, index (repository + index)}
										<a
											class="text-action mb-1 block break-all text-accent"
											href={repository}
											target="_blank"
											rel="external noreferrer"
										>
											{repository}
											<ExternalLink size={10} aria-hidden="true" />
										</a>
									{/each}
								</div>
								<div>
									<p class="machine-label mb-1">About the project</p>
									<p class="text-[13px] leading-relaxed whitespace-pre-line text-muted">
										{submission.about}
									</p>
								</div>
								<div>
									<p class="machine-label mb-1">Challenge &amp; solution</p>
									<p class="text-[13px] leading-relaxed whitespace-pre-line text-muted">
										{submission.challenge}
									</p>
								</div>
								<div>
									<p class="machine-label mb-1">Video presentation</p>
									<a
										class="text-action break-all text-accent"
										href={submission.videoUrl}
										target="_blank"
										rel="external noreferrer"
									>
										{submission.videoUrl}
										<ExternalLink size={10} aria-hidden="true" />
									</a>
								</div>
							</div>

							<div class="mt-5">
								<Notice tone="info">
									<span class="text-secondary">Demo snapshot</span> The Go API will replace these placeholder
									commit references with each repository’s default-branch commit at or before the submission
									timestamp.
								</Notice>
							</div>
							<div class="mt-4 overflow-x-auto border border-line">
								<table class="data-table min-w-[520px]">
									<thead>
										<tr>
											<th>Repository</th>
											<th>Branch</th>
											<th>Commit</th>
										</tr>
									</thead>
									<tbody>
										{#each submission.commitSnapshot as commit (commit.repositoryUrl)}
											<tr>
												<td class="text-xs break-all">{commit.repositoryUrl}</td>
												<td class="font-mono text-xs">{commit.defaultBranch}</td>
												<td class="font-mono text-xs">{commit.commitSha}</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				{:else}
					<div class="panel">
						<div class="panel-header">
							<span class="machine-label">project.submission</span>
							<span class="font-mono text-[11px] text-muted">AWAITING</span>
						</div>
						<div
							class="flex min-h-[280px] flex-col items-center justify-center px-6 py-8 text-center"
						>
							<ArrowRight size={22} stroke-width={1.4} class="mb-3 text-muted" aria-hidden="true" />
							<p class="text-[15px] text-ink">No project submitted yet</p>
							<p class="mt-2 max-w-[300px] text-[12px] leading-relaxed text-muted">
								This team can save a draft and submit once from the participant flow. Once final,
								the submission locks.
							</p>
							<a href={resolve('/(site)/access')} class="text-action mt-4 text-accent">
								Preview participant access <ArrowRight size={11} aria-hidden="true" />
							</a>
						</div>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</section>

<Modal open={Boolean(moveMemberId)} title="Move team member" onclose={() => (moveMemberId = null)}>
	<p>
		Move <span class="text-ink">{movingMember?.name}</span> to another team. The destination must have
		space.
	</p>
	<div class="mt-4">
		<label class="field-label" for="move-team">Destination team</label>
		<select id="move-team" class="select" bind:value={moveTargetTeam}>
			<option value="">Select a team…</option>
			{#each buildWeek.teams.filter((entry) => entry.id !== team?.id) as destination (destination.id)}
				<option value={destination.id}>
					{destination.name} ({buildWeek.registrants.filter(
						(entry) => entry.teamId === destination.id
					).length}/{destination.maxMembers})
				</option>
			{/each}
		</select>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (moveMemberId = null)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={moveMember} disabled={!moveTargetTeam}>
			Move member
		</button>
	{/snippet}
</Modal>

<Modal
	open={Boolean(removeMemberId)}
	title="Remove from team?"
	onclose={() => (removeMemberId = null)}
>
	<p>
		Remove this member from {team?.name ?? 'the team'} and return them to the team-matching pool. Their
		registration is retained.
	</p>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (removeMemberId = null)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={removeMember}>Remove from team</button>
	{/snippet}
</Modal>
