<script lang="ts">
	import { CalendarDays, Check, Plus, Rows3 } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { resolvePublicState } from '#lib/content/events.js';
	import type { EventManagement, ManagementEvent } from '#lib/services/management.js';
	import {
		EVENT_TIME_ZONE,
		formatEventDate,
		humanState,
		zonedDateTimeToDate
	} from '#lib/utils/format.js';

	let { buildWeek, preview = false }: { buildWeek: EventManagement; preview?: boolean } = $props();
	let createOpen = $state(false);
	let saving = $state(false);
	let name = $state('');
	let buildStart = $state('');
	let buildEnd = $state('');
	let registrationOpens = $state('');
	const timezone = EVENT_TIME_ZONE;
	let errors = $state<Record<string, string>>({});
	let notice = $state('');
	let noticeTone = $state<'success' | 'danger'>('success');

	const liveEvents = $derived(
		buildWeek.events
			.filter((workspace) => !workspace.completedAt)
			.sort((a, b) => b.event.buildStart.localeCompare(a.event.buildStart))
	);
	const pastEvents = $derived(
		buildWeek.events
			.filter((workspace) => workspace.completedAt)
			.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
	);

	function eventState(eventId: string) {
		const workspace = buildWeek.events.find((entry) => entry.id === eventId);
		return workspace ? humanState(resolvePublicState(workspace.event)) : 'Unknown';
	}

	async function openEvent(eventId: string) {
		if (saving) return;
		saving = true;
		try {
			const result = await buildWeek.switchEvent(eventId);
			if (result.ok) await goto(resolve('/admin/event'));
			else {
				noticeTone = 'danger';
				notice = result.message ?? 'Could not open this event.';
			}
		} finally {
			saving = false;
		}
	}

	async function create(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		errors = {};
		notice = '';

		const start = buildStart ? zonedDateTimeToDate(buildStart, timezone) : null;
		const end = buildEnd ? zonedDateTimeToDate(buildEnd, timezone) : null;
		const opens = zonedDateTimeToDate(registrationOpens, timezone);
		if (!name.trim()) errors.name = 'Enter an event name.';
		if (!buildStart) errors.buildStart = 'Choose when the build starts.';
		else if (!start) errors.buildStart = 'That start time does not exist in New York.';
		if (!buildEnd) errors.buildEnd = 'Choose when the build ends.';
		else if (!end) errors.buildEnd = 'That end time does not exist in New York.';
		if (start && end && start >= end) errors.buildEnd = 'Build end must be after the build start.';
		if (registrationOpens && (!opens || (start && opens >= start))) {
			errors.registrationOpens = 'Choose a valid time before the build starts.';
		}
		if (Object.keys(errors).length) return;

		saving = true;
		const result = await Promise.resolve(
			buildWeek.createEvent({ name, buildStart, buildEnd, timezone, registrationOpens })
		).finally(() => {
			saving = false;
		});
		if (!result.ok) {
			errors = result.errors ?? {};
			noticeTone = 'danger';
			notice = result.message ?? '';
			return;
		}
		noticeTone = 'success';
		notice = result.message ?? 'Event created.';
		createOpen = false;
		name = '';
		buildStart = '';
		buildEnd = '';
		registrationOpens = '';
	}
</script>

<svelte:head>
	<title>Events — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / events</p>
			<h1 class="page-title text-ink">events<span class="text-accent"><BlinkingCursor /></span></h1>
			<p class="mt-3 max-w-[680px] text-[14px] leading-relaxed text-muted">
				Choose an event to update its settings or manage its registrations and teams.
			</p>
		</div>
		<button type="button" class="btn btn-primary" onclick={() => (createOpen = !createOpen)}>
			<Plus size={14} aria-hidden="true" /> New event
		</button>
	</div>

	{#if notice}
		<div class="mb-5" aria-live="polite"><Notice tone={noticeTone}>{notice}</Notice></div>
	{/if}

	{#if createOpen}
		<form class="panel mb-5" onsubmit={create} novalidate>
			<div class="panel-header">
				<span class="machine-label flex items-center gap-2 text-accent">
					<CalendarDays size={13} aria-hidden="true" /> [ new event ]
				</span>
				<span class="font-mono text-[11px] text-muted">NEW YORK TIME (ET)</span>
			</div>
			<div class="grid gap-4 px-5 py-5 sm:grid-cols-2">
				<div class="sm:col-span-2">
					<label class="field-label" for="new-event-name">Event name</label>
					<input
						id="new-event-name"
						class="input"
						class:is-invalid={errors.name}
						bind:value={name}
						placeholder="Build Week — Spring 2027"
					/>
					{#if errors.name}<p class="field-error">{errors.name}</p>{/if}
				</div>
				<div>
					<label class="field-label" for="new-event-start">Build start</label>
					<input
						id="new-event-start"
						class="input"
						class:is-invalid={errors.buildStart}
						type="datetime-local"
						bind:value={buildStart}
					/>
					{#if errors.buildStart}<p class="field-error">{errors.buildStart}</p>{/if}
				</div>
				<div>
					<label class="field-label" for="new-event-end">Build end</label>
					<input
						id="new-event-end"
						class="input"
						class:is-invalid={errors.buildEnd}
						type="datetime-local"
						bind:value={buildEnd}
					/>
					{#if errors.buildEnd}<p class="field-error">{errors.buildEnd}</p>{/if}
				</div>
				{#if !preview}
					<div>
						<label class="field-label" for="new-event-registration-opens">
							Registration opens (optional)
						</label>
						<input
							id="new-event-registration-opens"
							class="input"
							class:is-invalid={errors.registrationOpens}
							type="datetime-local"
							bind:value={registrationOpens}
							aria-invalid={Boolean(errors.registrationOpens)}
						/>
						{#if errors.registrationOpens}<p class="field-error">{errors.registrationOpens}</p>{/if}
						<p class="mt-2 text-[12px] text-muted">Leave blank to open registration manually.</p>
					</div>
				{/if}
				<div class="flex items-end justify-end gap-3" class:sm:col-span-2={preview}>
					<button type="button" class="btn btn-secondary" onclick={() => (createOpen = false)}>
						Cancel
					</button>
					<button type="submit" class="btn btn-primary" disabled={saving}>Create event</button>
				</div>
			</div>
		</form>
	{/if}

	{#snippet eventCard(workspace: ManagementEvent)}
		{@const active = workspace.id === buildWeek.activeEventId}
		{@const submissionCount = workspace.submissions.length}
		{@const reviewCount = workspace.reviews.filter(
			(review) => review.status === 'submitted'
		).length}
		<article class="panel {active ? 'border-accent' : ''}">
			<div class="flex flex-col gap-4 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
				<div class="min-w-0">
					<div class="flex flex-wrap items-center gap-2">
						<span class="machine-label text-accent">
							{workspace.completedAt ? 'complete' : eventState(workspace.id)}
						</span>
						{#if active && !workspace.completedAt}
							<span
								class="inline-flex items-center gap-1 border border-accent px-2 py-0.5 font-mono text-[10px] tracking-[0.08em] text-accent uppercase"
							>
								<Check size={10} aria-hidden="true" /> active
							</span>
						{/if}
					</div>
					<h2 class="mt-2 font-display text-[22px] font-semibold text-ink">
						{workspace.event.name}
					</h2>
					<p class="mt-1 text-[13px] text-muted">
						{formatEventDate(workspace.event.buildStart, workspace.event.timezone)} –
						{formatEventDate(workspace.event.buildEnd, workspace.event.timezone)}
					</p>
					{#if workspace.completedAt}
						<p class="mt-1 text-[12px] text-muted">
							Completed {formatEventDate(workspace.completedAt, 'UTC')}
						</p>
					{/if}
				</div>
				<div class="grid shrink-0 grid-cols-2 gap-x-6 gap-y-2 text-[12px] sm:grid-cols-4">
					<div>
						<p class="machine-label">Registrants</p>
						<p class="mt-1 font-mono text-ink">{workspace.registrants.length}</p>
					</div>
					<div>
						<p class="machine-label">Teams</p>
						<p class="mt-1 font-mono text-ink">{workspace.teams.length}</p>
					</div>
					{#if preview}
						<div>
							<p class="machine-label">Submissions</p>
							<p class="mt-1 font-mono text-ink">{submissionCount}</p>
						</div>
						<div>
							<p class="machine-label">Reviews</p>
							<p class="mt-1 font-mono text-ink">{reviewCount}</p>
						</div>
					{/if}
				</div>
				<div class="flex shrink-0 flex-wrap gap-2">
					{#if workspace.completedAt}
						<a href={resolve('/admin/events/[id]', { id: workspace.id })} class="btn btn-secondary">
							View archive
						</a>
					{:else if active}
						<span class="btn btn-secondary cursor-default opacity-60">
							<Rows3 size={13} aria-hidden="true" /> Selected
						</span>
						<a href={resolve('/admin/event')} class="btn btn-secondary">Settings</a>
						<a href={resolve('/admin/teams')} class="btn btn-secondary">Teams</a>
					{:else}
						<button
							type="button"
							class="btn btn-secondary"
							onclick={() => openEvent(workspace.id)}
							disabled={saving}
						>
							Open event
						</button>
					{/if}
				</div>
			</div>
		</article>
	{/snippet}

	<div class="space-y-4">
		{#if !buildWeek.events.length}
			<p class="panel px-5 py-8 text-sm text-muted">
				No events yet. Create an event to get started.
			</p>
		{/if}
		{#if liveEvents.length}
			<div>
				<p class="machine-label mb-2">Live and planned events</p>
				<div class="space-y-4">
					{#each liveEvents as workspace (workspace.id)}
						{@render eventCard(workspace)}
					{/each}
				</div>
			</div>
		{/if}

		{#if pastEvents.length}
			<div>
				<p class="machine-label mb-2">Past events / archive</p>
				<div class="space-y-4">
					{#each pastEvents as workspace (workspace.id)}
						{@render eventCard(workspace)}
					{/each}
				</div>
			</div>
		{/if}
	</div>
</section>
