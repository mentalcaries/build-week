<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, Plus, Users } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const team = $derived(buildWeek.teams.find((entry) => entry.id === params.id));
	const members = $derived(
		buildWeek.registrants.filter((registrant) => registrant.teamId === params.id)
	);
	const submission = $derived(buildWeek.submissions.find((entry) => entry.teamId === params.id));
	const availableSolo = $derived(buildWeek.registrants.filter((registrant) => !registrant.teamId));

	let selectedSolo = $state('');
	let feedback = $state('');

	$effect(() => {
		if (!selectedSolo && availableSolo[0]) selectedSolo = availableSolo[0].id;
	});

	function addMember() {
		if (!selectedSolo) return;
		const result = buildWeek.assignRegistrant(selectedSolo, params.id);
		feedback = result.message ?? '';
		selectedSolo = '';
	}

	async function copyCode() {
		if (!team) return;
		try {
			await navigator.clipboard.writeText(team.code);
			feedback = 'Team code copied to the clipboard.';
		} catch {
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
			<h1 class="font-display text-3xl font-semibold text-ink">This team does not exist_</h1>
			<p class="mt-3 text-[14px] text-muted">
				Reset the prototype data or return to the team roster.
			</p>
			<a href={resolve('/admin/teams')} class="btn btn-secondary mt-5">Return to teams</a>
		</div>
	{:else}
		<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="machine-label mb-2">organiser.console / teams / {team.code.toLowerCase()}</p>
				<h1 class="page-title text-ink">{team.name}<span class="text-accent">_</span></h1>
				<div class="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-muted">
					<span>{team.code}</span>
					<button type="button" class="text-action" onclick={copyCode}>
						<Copy size={10} aria-hidden="true" /> Copy code
					</button>
					<span class="text-secondary">/</span>
					<span>{members.length} {members.length === 1 ? 'member' : 'members'}</span>
				</div>
			</div>
			<span
				class="inline-flex items-center gap-2 border border-line bg-surface px-3 py-2 text-[11px] tracking-[0.08em] uppercase {submission
					? 'text-accent'
					: 'text-muted'}"
			>
				<span
					class:status-dot={Boolean(submission)}
					class:status-ring={!submission}
					aria-hidden="true"
				></span>
				{submission ? 'Submission locked' : 'No submission yet'}
			</span>
		</div>

		{#if feedback}
			<div class="mb-5" aria-live="polite"><Notice tone="success">{feedback}</Notice></div>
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
								<span class="shrink-0 text-[11px] tracking-[0.08em] text-secondary uppercase">
									{member.source === 'team-captain' ? 'team registration' : 'individual'}
								</span>
							</div>
						{/each}
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">[ add solo builder ]</span>
					</div>
					<div class="px-5 py-5">
						{#if availableSolo.length}
							<label class="field-label" for="solo-select">Unassigned registrant</label>
							<select id="solo-select" class="select" bind:value={selectedSolo}>
								{#each availableSolo as person (person.id)}
									<option value={person.id}>{person.name} — {person.email}</option>
								{/each}
							</select>
							<button type="button" class="btn btn-secondary mt-3 w-full" onclick={addMember}>
								<Plus size={13} aria-hidden="true" /> Add to team
							</button>
						{:else}
							<div class="flex items-center gap-3 border border-line bg-canvas px-4 py-4">
								<Check size={16} class="text-accent" aria-hidden="true" />
								<p class="text-[13px] text-muted">Every solo builder has a team.</p>
							</div>
						{/if}
						<p class="field-help">
							Assignments update the registrant list immediately. Access revocation belongs to the
							backend phase.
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
									<span class="text-secondary">// commit capture pending backend</span> The submission
									timestamp is recorded. Backend integration will attach the latest default-branch commit
									at or before this instant for each repository.
								</Notice>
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

				<div class="border border-line bg-surface px-4 py-4">
					<div class="flex items-start gap-3">
						<Users class="mt-0.5 shrink-0 text-muted" size={14} aria-hidden="true" />
						<p class="text-[12px] leading-relaxed text-muted">
							Team membership is displayed from the local prototype store. No database or access
							sessions are active in this frontend phase.
						</p>
					</div>
				</div>
			</div>
		</div>
	{/if}
</section>
