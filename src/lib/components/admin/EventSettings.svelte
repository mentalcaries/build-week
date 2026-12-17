<script lang="ts">
	import {
		ArrowUpRight,
		CalendarDays,
		LockKeyhole,
		RotateCcw,
		Save,
		UnlockKeyhole
	} from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { tick, untrack } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import EventStatus from '#lib/components/ui/EventStatus.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { resolvePublicState } from '#lib/content/events.js';
	import type { EventDetails, RegistrationSchedule } from '#lib/services/management.js';
	import type { ActionResult, EventConfig, PublicEventState } from '#lib/types.js';
	import {
		EVENT_TIME_ZONE,
		eventDateInput,
		formatEventDateTime,
		humanState,
		zonedDateTimeToDate
	} from '#lib/utils/format.js';

	let {
		buildWeek,
		preview,
		publication
	}: {
		buildWeek: {
			event: EventConfig;
			activeEventId: string;
			updateEvent: (details: EventDetails) => void | Promise<ActionResult>;
			setRegistrationOpen: (open: boolean) => void | Promise<ActionResult>;
		};
		preview?: {
			setSubmissionsOpen: (open: boolean) => void;
			setPublicPreview: (state: PublicEventState) => void;
			syncFromStorage: () => void;
			reset: () => void;
		};
		publication?: {
			schedule: RegistrationSchedule;
			publish: () => Promise<ActionResult>;
			useSchedule: () => Promise<ActionResult>;
		};
	} = $props();

	let eventName = $state(untrack(() => buildWeek.event.name));
	let buildStart = $state(
		untrack(() => eventDateInput(buildWeek.event.buildStart, buildWeek.event.timezone))
	);
	let buildEnd = $state(
		untrack(() => eventDateInput(buildWeek.event.buildEnd, buildWeek.event.timezone))
	);
	let registrationOpens = $state(
		untrack(() => eventDateInput(publication?.schedule.opensAt ?? '', EVENT_TIME_ZONE))
	);
	let errors = $state<Record<string, string>>({});
	let notice = $state('');
	let noticeTone = $state<'info' | 'success' | 'danger'>('info');
	let closeConfirm = $state(false);
	let reopenConfirm = $state(false);
	let stateSelector = $state<PublicEventState>(untrack(() => resolvePublicState(buildWeek.event)));
	let saving = $state(false);

	const isRegistrationOpen = $derived(buildWeek.event.registrationState === 'open');
	const isScheduled = $derived(
		publication?.schedule.mode === 'not_open' && Boolean(publication.schedule.opensAt)
	);
	const datesDirty = $derived(
		eventName.trim() !== buildWeek.event.name ||
			buildStart !== eventDateInput(buildWeek.event.buildStart, buildWeek.event.timezone) ||
			buildEnd !== eventDateInput(buildWeek.event.buildEnd, buildWeek.event.timezone) ||
			registrationOpens !== eventDateInput(publication?.schedule.opensAt ?? '', EVENT_TIME_ZONE)
	);
	const isComplete = $derived(Boolean(buildWeek.event.completedAt));
	const publicPreviewStatus = $derived(humanState(resolvePublicState(buildWeek.event)));

	async function saveDates(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		errors = {};
		notice = '';

		if (!eventName.trim()) errors.name = 'Enter an event name.';
		if (preview) {
			const start = zonedDateTimeToDate(buildStart, EVENT_TIME_ZONE);
			const end = zonedDateTimeToDate(buildEnd, EVENT_TIME_ZONE);
			if (buildStart && !start) errors.buildStart = 'Choose a valid start time in New York.';
			if (buildEnd && !end) errors.buildEnd = 'Choose a valid end time in New York.';
			if (start && end && start >= end)
				errors.buildEnd = 'Build end must be after the build start.';
		} else {
			if (!buildStart) errors.buildStart = 'Choose when the build starts.';
			if (!buildEnd) errors.buildEnd = 'Choose when the build ends.';
		}
		if (Object.keys(errors).length) {
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}

		saving = true;
		try {
			const result = await buildWeek.updateEvent({
				name: eventName,
				buildStart,
				buildEnd,
				timezone: EVENT_TIME_ZONE,
				registrationOpens
			});
			errors = result?.errors ?? {};
			noticeTone = result?.ok === false ? 'danger' : 'success';
			notice = result?.message ?? (result?.ok === false ? '' : 'Event dates saved.');
		} finally {
			saving = false;
		}
	}

	async function updatePublication(action: () => Promise<ActionResult>) {
		if (saving) return;
		saving = true;
		try {
			const result = await action();
			noticeTone = result.ok ? 'success' : 'danger';
			notice = result.message ?? '';
		} finally {
			saving = false;
		}
	}

	async function changeRegistration(open: boolean) {
		if (saving) return;
		saving = true;
		try {
			const result = await buildWeek.setRegistrationOpen(open);
			stateSelector = resolvePublicState(buildWeek.event);
			closeConfirm = reopenConfirm = false;
			noticeTone = result?.ok === false ? 'danger' : 'success';
			notice =
				result?.message ??
				(open
					? 'Registration reopened for new entries.'
					: 'Registration closed. Existing registrations and teams were kept.');
		} finally {
			saving = false;
		}
	}

	function openReopen() {
		preview?.syncFromStorage();
		reopenConfirm = true;
	}

	function setState(event: SubmitEvent) {
		event.preventDefault();
		preview?.setPublicPreview(stateSelector);
		noticeTone = 'info';
		notice = `Public page state changed to ${humanState(stateSelector).toLowerCase()}.`;
	}

	function resetPrototype() {
		preview?.reset();
		window.location.reload();
	}
</script>

<svelte:head>
	<title>Event control — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / event</p>
			<h1 class="page-title text-ink">
				event.config<span class="text-accent"><BlinkingCursor /></span>
			</h1>
			<p class="mt-3 max-w-[620px] text-[14px] leading-relaxed text-muted">
				Set the build dates and control when your community can register{preview
					? ' and submit projects'
					: ''}.
			</p>
		</div>
		<EventStatus status={publicPreviewStatus} solid={isRegistrationOpen} />
	</div>

	{#if notice}
		<div class="mb-6">
			<Notice tone={noticeTone}>{notice}</Notice>
		</div>
	{/if}

	{#if isComplete}
		<div class="mb-6">
			<Notice tone="success">
				This event is complete. Configuration is read-only; the event archive keeps the final
				results, teams, scores, and winners.
				<a
					href={resolve('/admin/events/[id]', { id: buildWeek.activeEventId })}
					class="text-action ml-1"
				>
					Open archive
				</a>
			</Notice>
		</div>
	{/if}

	<fieldset
		disabled={isComplete || saving}
		class="grid min-w-0 items-start gap-5 border-0 p-0 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.65fr)]"
	>
		<div class="space-y-5">
			<form class="panel" onsubmit={saveDates} novalidate>
				<div class="panel-header">
					<span class="machine-label flex items-center gap-2 text-accent">
						<CalendarDays size={13} aria-hidden="true" /> [ build settings ]
					</span>
					<span class="font-mono text-[11px] text-muted">NEW YORK TIME (ET)</span>
				</div>

				<div class="px-5 py-5 sm:px-6">
					<div>
						<label class="field-label" for="event-name">Event name</label>
						<input
							id="event-name"
							class="input"
							bind:value={eventName}
							type="text"
							aria-invalid={Boolean(errors.name)}
						/>
						{#if errors.name}<p class="field-error" role="alert">{errors.name}</p>{/if}
					</div>

					<div class="mt-5 grid gap-4 sm:grid-cols-2">
						<div>
							<label class="field-label" for="build-start">Build start</label>
							<input
								id="build-start"
								class="input"
								class:is-invalid={errors.buildStart}
								bind:value={buildStart}
								type="datetime-local"
								step="1"
								aria-invalid={Boolean(errors.buildStart)}
							/>
							{#if errors.buildStart}
								<p class="field-error" role="alert">{errors.buildStart}</p>
							{/if}
						</div>
						<div>
							<label class="field-label" for="build-end">Build end</label>
							<input
								id="build-end"
								class="input"
								class:is-invalid={errors.buildEnd}
								bind:value={buildEnd}
								type="datetime-local"
								step="1"
								aria-invalid={Boolean(errors.buildEnd)}
							/>
							{#if errors.buildEnd}
								<p class="field-error" role="alert">{errors.buildEnd}</p>
							{/if}
						</div>
					</div>

					{#if publication}
						<div class="mt-5 sm:w-1/2 sm:pr-2">
							<label class="field-label" for="registration-opens">
								Registration opens (optional)
							</label>
							<input
								id="registration-opens"
								class="input"
								class:is-invalid={errors.registrationOpens}
								bind:value={registrationOpens}
								type="datetime-local"
								step="1"
								aria-invalid={Boolean(errors.registrationOpens)}
							/>
							{#if errors.registrationOpens}
								<p class="field-error" role="alert">{errors.registrationOpens}</p>
							{/if}
						</div>
					{/if}

					<div
						class="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<p class="text-[12px] text-muted">
							{publication
								? 'Leave registration opening blank to open it manually.'
								: 'Set a one-week build window.'}
						</p>
						<button type="submit" class="btn btn-primary">
							<Save size={13} aria-hidden="true" /> Save dates
						</button>
					</div>
				</div>
			</form>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">[ registration ]</span>
					<span class="font-mono text-[12px] text-accent">
						{isRegistrationOpen
							? 'OPEN'
							: publication?.schedule.published &&
								  isScheduled &&
								  buildWeek.event.lifecycle === 'upcoming'
								? 'SCHEDULED'
								: 'CLOSED'}
					</span>
				</div>
				<div class="grid gap-px bg-line sm:grid-cols-[minmax(0,1fr)_220px]">
					<div class="bg-surface px-5 py-5">
						<p class="text-[15px] leading-relaxed text-ink">
							People can register with a team or join solo.
						</p>
						<p class="mt-2 text-[13px] leading-relaxed text-muted">
							Closing registration stops new entries; existing registrants and teams stay in the
							console. You can reopen before kickoff.
						</p>
					</div>
					<div class="flex flex-col justify-center gap-2 bg-surface px-5 py-5">
						{#if publication && !publication.schedule.published}
							<p class="text-[12px] leading-relaxed text-muted">
								Publish the event before opening registration.
							</p>
						{:else if isRegistrationOpen}
							<button
								type="button"
								class="btn btn-secondary w-full"
								onclick={() => (closeConfirm = true)}
							>
								<LockKeyhole size={13} aria-hidden="true" /> Close registration
							</button>
						{:else if buildWeek.event.lifecycle === 'tba'}
							<p class="text-[12px] leading-relaxed text-muted">
								Announce the event before opening registration.
							</p>
						{:else if !preview && buildWeek.event.lifecycle === 'progress'}
							<p class="text-[12px] leading-relaxed text-muted">The build has already started.</p>
						{:else}
							<button type="button" class="btn btn-primary w-full" onclick={openReopen}>
								<UnlockKeyhole size={13} aria-hidden="true" />
								{!preview && buildWeek.event.registrationState === 'not_open'
									? 'Open registration'
									: 'Reopen registration'}
							</button>
							{#if isScheduled}
								<button
									type="button"
									class="btn btn-secondary w-full"
									onclick={() => (closeConfirm = true)}
								>
									<LockKeyhole size={13} aria-hidden="true" /> Pause schedule
								</button>
							{/if}
						{/if}
						{#if publication && publication.schedule.published && publication.schedule.opensAt && !isScheduled && buildWeek.event.lifecycle === 'upcoming'}
							<button
								type="button"
								class="btn btn-secondary w-full"
								onclick={() => publication && updatePublication(publication.useSchedule)}
							>
								Use saved schedule
							</button>
						{/if}
					</div>
				</div>
			</div>

			{#if preview}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">[ project submissions ]</span>
						<span class="font-mono text-[12px] text-accent">
							{buildWeek.event.submissionsOpen ? 'OPEN' : 'CLOSED'}
						</span>
					</div>
					<div class="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
						<p class="max-w-[540px] text-[13px] leading-relaxed text-muted">
							Submissions are final. Teams can save drafts, but once a project is submitted the
							record locks. Closing submissions prevents new final submissions.
						</p>
						<button
							type="button"
							class="btn btn-secondary shrink-0"
							onclick={() => preview?.setSubmissionsOpen(!buildWeek.event.submissionsOpen)}
						>
							{buildWeek.event.submissionsOpen ? 'Close submissions' : 'Open submissions'}
						</button>
					</div>
				</div>

				<div class="border border-dashed border-secondary/50 bg-surface px-5 py-5">
					<p class="machine-label mb-2 text-secondary">Event stage</p>
					<p class="mb-4 text-[13px] leading-relaxed text-muted">
						Choose which stage to show on the event page.
					</p>
					<form class="flex flex-col gap-3 sm:flex-row" onsubmit={setState}>
						<select
							class="select sm:max-w-[240px]"
							bind:value={stateSelector}
							aria-label="Public page state"
						>
							{#each ['open', 'progress', 'upcoming', 'tba'] as state (state)}
								<option value={state}>{humanState(state as PublicEventState)}</option>
							{/each}
						</select>
						<button type="submit" class="btn btn-secondary">Apply state</button>
					</form>
				</div>

				<button
					type="button"
					class="inline-flex items-center gap-2 text-[12px] text-muted hover:text-danger"
					onclick={resetPrototype}
				>
					<RotateCcw size={11} aria-hidden="true" /> Reset all preview data
				</button>
			{/if}
		</div>

		<div class="space-y-5">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">Public event page</span>
				</div>
				<div class="px-5 py-5">
					<p class="machine-label mb-2">{preview ? 'Currently displayed' : 'Visibility'}</p>
					<p class="text-[15px] text-ink">
						{publication
							? publication.schedule.published
								? 'Published'
								: 'Private'
							: publicPreviewStatus}
					</p>
					<p class="mt-1 text-[12px] text-muted">
						Build starts: {formatEventDateTime(
							eventDateInput(buildWeek.event.buildStart, buildWeek.event.timezone),
							EVENT_TIME_ZONE
						)} ET
					</p>
					{#if publication?.schedule.opensAt}
						<p class="mt-1 text-[12px] text-muted">
							Scheduled registration: {formatEventDateTime(
								publication.schedule.opensAt,
								EVENT_TIME_ZONE
							)} ET
						</p>
					{/if}
					{#if publication && !publication.schedule.published}
						<p class="mt-3 text-[13px] text-muted">
							{datesDirty
								? 'Save your dates before publishing.'
								: 'Publish to announce this event on the registration page.'}
						</p>
						<button
							type="button"
							class="btn btn-primary mt-4 w-full"
							disabled={datesDirty}
							onclick={() => publication && updatePublication(publication.publish)}
						>
							Publish event
						</button>
					{:else}
						<a href={resolve('/(site)/register')} class="btn btn-secondary mt-4 w-full">
							View public page <ArrowUpRight size={13} aria-hidden="true" />
						</a>
					{/if}
				</div>
			</div>

			{#if preview}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label">Countdown</span>
					</div>
					<div class="px-5 py-5 text-[13px] leading-relaxed text-muted">
						<p>
							Set a start date to show a countdown on the event page. You’ll still need to open
							registration separately.
						</p>
					</div>
				</div>
			{/if}

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">competition.rules</span>
					<span class="font-mono text-[11px] text-muted">v{buildWeek.event.rulesVersion}</span>
				</div>
				<div class="px-5 py-5">
					<p class="text-sm leading-relaxed text-muted">
						This event uses version {buildWeek.event.rulesVersion} of the competition rules.
					</p>
					<a href={resolve('/(site)/rules')} class="btn btn-secondary mt-4 w-full">
						View competition rules <ArrowUpRight size={13} aria-hidden="true" />
					</a>
				</div>
			</div>
		</div>
	</fieldset>
</section>

<Modal open={closeConfirm} title="Close registration?" onclose={() => (closeConfirm = false)}>
	<div class="space-y-4">
		<p>This stops new registrations.</p>
		<ul class="space-y-1.5 border border-line bg-canvas px-4 py-3 text-[15px]">
			<li>Existing entries and teams are kept.</li>
			<li>You can reopen registration before kickoff.</li>
			{#if publication?.schedule.opensAt}
				<li>Registration will stay closed until you reopen it or restore the schedule.</li>
			{/if}
		</ul>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (closeConfirm = false)}>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			onclick={() => changeRegistration(false)}
			disabled={saving}
		>
			Confirm close
		</button>
	{/snippet}
</Modal>

<Modal
	open={reopenConfirm}
	title={!preview && buildWeek.event.registrationState === 'not_open'
		? 'Open registration?'
		: 'Reopen registration?'}
	onclose={() => (reopenConfirm = false)}
>
	<div class="space-y-4">
		<p>This immediately allows new solo and team registrations.</p>
		<ul class="space-y-1.5 border border-line bg-canvas px-4 py-3 text-[13px]">
			<li>The public page switches to registration open.</li>
			<li>Existing entries and teams remain unchanged.</li>
		</ul>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (reopenConfirm = false)}>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			onclick={() => changeRegistration(true)}
			disabled={saving}
		>
			{!preview && buildWeek.event.registrationState === 'not_open'
				? 'Confirm open'
				: 'Confirm reopen'}
		</button>
	{/snippet}
</Modal>
