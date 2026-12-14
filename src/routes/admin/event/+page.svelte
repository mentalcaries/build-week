<script lang="ts">
	import {
		ArrowUpRight,
		CalendarDays,
		Check,
		LockKeyhole,
		RotateCcw,
		Save,
		UnlockKeyhole
	} from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import EventStatus from '#lib/components/ui/EventStatus.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { resolvePublicState } from '#lib/content/events.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { PublicEventState } from '#lib/types.js';
	import { formatEventDateTime, humanState, zonedDateTimeToDate } from '#lib/utils/format.js';

	let eventName = $state(buildWeek.event.name);
	let buildStart = $state(buildWeek.event.buildStart);
	let buildEnd = $state(buildWeek.event.buildEnd);
	let timezone = $state(buildWeek.event.timezone);
	let errors = $state<Record<string, string>>({});
	let notice = $state('');
	let noticeTone = $state<'info' | 'success' | 'danger'>('info');
	let closeConfirm = $state(false);
	let reopenConfirm = $state(false);
	let stateSelector = $state<PublicEventState>(resolvePublicState(buildWeek.event));

	const isRegistrationOpen = $derived(buildWeek.event.registrationState === 'open');
	const isComplete = $derived(Boolean(buildWeek.event.completedAt));
	const publicPreviewStatus = $derived(humanState(resolvePublicState(buildWeek.event)));

	async function saveDates(event: SubmitEvent) {
		event.preventDefault();
		errors = {};
		notice = '';

		const start = buildStart ? zonedDateTimeToDate(buildStart, timezone) : null;
		const end = buildEnd ? zonedDateTimeToDate(buildEnd, timezone) : null;

		if (buildStart && !start) {
			errors.buildStart = 'That start time does not exist in the selected time zone.';
		}
		if (buildEnd && !end) {
			errors.buildEnd = 'That end time does not exist in the selected time zone.';
		}
		if (start && end && start >= end) {
			errors.buildEnd = 'Build end must be after the build start.';
		}
		if (Object.keys(errors).length) {
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}

		buildWeek.updateEvent({ name: eventName, buildStart, buildEnd, timezone });
		noticeTone = 'success';
		notice = 'Event settings saved locally. The public page now reflects these values.';
	}

	function confirmClose() {
		buildWeek.setRegistrationOpen(false);
		stateSelector = resolvePublicState(buildWeek.event);
		closeConfirm = false;
		noticeTone = 'info';
		notice = 'Registration closed. Existing registrations and teams were kept.';
	}

	function openReopen() {
		buildWeek.syncFromStorage();
		reopenConfirm = true;
	}

	function confirmReopen() {
		buildWeek.setRegistrationOpen(true);
		stateSelector = resolvePublicState(buildWeek.event);
		reopenConfirm = false;
		noticeTone = 'success';
		notice = 'Registration reopened for new entries.';
	}

	function setState(event: SubmitEvent) {
		event.preventDefault();
		buildWeek.setPublicPreview(stateSelector);
		noticeTone = 'info';
		notice = `Public page state changed to ${humanState(stateSelector).toLowerCase()}.`;
	}

	function resetPrototype() {
		buildWeek.reset();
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
				Set the build dates and control when your community can register and submit projects.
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
		disabled={isComplete}
		class="grid min-w-0 items-start gap-5 border-0 p-0 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.65fr)]"
	>
		<div class="space-y-5">
			<form class="panel" onsubmit={saveDates} novalidate>
				<div class="panel-header">
					<span class="machine-label flex items-center gap-2 text-accent">
						<CalendarDays size={13} aria-hidden="true" /> [ build settings ]
					</span>
					<span class="font-mono text-[11px] text-muted">DATES / TIMEZONE</span>
				</div>

				<div class="px-5 py-5 sm:px-6">
					<div>
						<label class="field-label" for="event-name">Event name</label>
						<input id="event-name" class="input" bind:value={eventName} type="text" />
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
								aria-invalid={Boolean(errors.buildEnd)}
							/>
							{#if errors.buildEnd}
								<p class="field-error" role="alert">{errors.buildEnd}</p>
							{/if}
						</div>
					</div>

					<div class="mt-5 grid gap-4 sm:grid-cols-2">
						<div>
							<label class="field-label" for="timezone">Time zone</label>
							<select id="timezone" class="select" bind:value={timezone}>
								<option value="UTC">UTC</option>
								<option value="Europe/London">Europe/London</option>
								<option value="America/New_York">America/New_York</option>
								<option value="America/Los_Angeles">America/Los_Angeles</option>
								<option value="Asia/Tokyo">Asia/Tokyo</option>
							</select>
						</div>
						<div
							class="border-l border-line pl-4 text-[12px] leading-relaxed text-muted sm:self-end sm:pb-2"
						>
							Set a one-week build window. Dates appear on the public page after saving.
						</div>
					</div>

					<div
						class="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<p class="text-[12px] text-muted">
							Saved dates are sample data and live only in this browser.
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
						{isRegistrationOpen ? 'OPEN' : 'CLOSED'}
					</span>
				</div>
				<div class="grid gap-px bg-line sm:grid-cols-[minmax(0,1fr)_220px]">
					<div class="bg-surface px-5 py-5">
						<p class="text-[15px] leading-relaxed text-ink">
							People can register with a team or join solo.
						</p>
						<p class="mt-2 text-[13px] leading-relaxed text-muted">
							Closing registration stops new entries; existing registrants and teams stay in the
							console. You can reopen at any time.
						</p>
					</div>
					<div class="flex flex-col justify-center gap-2 bg-surface px-5 py-5">
						{#if isRegistrationOpen}
							<button
								type="button"
								class="btn btn-secondary w-full"
								onclick={() => (closeConfirm = true)}
							>
								<LockKeyhole size={13} aria-hidden="true" /> Close registration
							</button>
						{:else if buildWeek.event.lifecycle === 'tba'}
							<p class="text-[12px] leading-relaxed text-muted">
								No event is announced. Use the prototype lifecycle control below to preview an
								upcoming or in-progress event before opening registration.
							</p>
						{:else}
							<button type="button" class="btn btn-primary w-full" onclick={openReopen}>
								<UnlockKeyhole size={13} aria-hidden="true" /> Reopen registration
							</button>
						{/if}
					</div>
				</div>
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">[ project submissions ]</span>
					<span class="font-mono text-[12px] text-accent">
						{buildWeek.event.submissionsOpen ? 'OPEN' : 'CLOSED'}
					</span>
				</div>
				<div class="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
					<p class="max-w-[540px] text-[13px] leading-relaxed text-muted">
						Submissions are final. Teams can save drafts, but once a project is submitted the record
						locks. Closing submissions prevents new final submissions.
					</p>
					<button
						type="button"
						class="btn btn-secondary shrink-0"
						onclick={() => buildWeek.setSubmissionsOpen(!buildWeek.event.submissionsOpen)}
					>
						{buildWeek.event.submissionsOpen ? 'Close submissions' : 'Open submissions'}
					</button>
				</div>
			</div>

			<div class="border border-dashed border-secondary/50 bg-surface px-5 py-5">
				<p class="machine-label mb-2 text-secondary">prototype lifecycle control</p>
				<p class="mb-4 text-[13px] leading-relaxed text-muted">
					Force any public state to inspect every landing variant. This control will be replaced by
					the backend’s event lifecycle and registration gate.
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
				<RotateCcw size={11} aria-hidden="true" /> Reset all prototype data
			</button>
		</div>

		<div class="space-y-5">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">public.page / current display</span>
					<span class="font-mono text-[11px] text-muted">LIVE PREVIEW</span>
				</div>
				<div class="px-5 py-5">
					<p class="machine-label mb-2">Currently displayed</p>
					<p class="text-[15px] text-ink">{publicPreviewStatus}</p>
					<p class="mt-1 text-[12px] text-muted">
						Configured build start: {formatEventDateTime(
							buildWeek.event.buildStart,
							buildWeek.event.timezone
						)}
					</p>
					<a href={resolve('/(site)/register')} class="btn btn-secondary mt-4 w-full">
						View public page <ArrowUpRight size={13} aria-hidden="true" />
					</a>
				</div>
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label">countdown.rule</span>
				</div>
				<div class="px-5 py-5 text-[13px] leading-relaxed text-muted">
					<p>
						Shown only when an upcoming build start is saved. No date set: “Next build coming soon”
						without a timer.
					</p>
					<p class="mt-3 text-secondary">// countdown completion never opens registration</p>
				</div>
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">competition.rules</span>
					<span class="font-mono text-[11px] text-muted">v{buildWeek.event.rulesVersion}</span>
				</div>
				<div class="px-5 py-5">
					<p class="text-sm leading-relaxed text-muted">
						Teams are linked to the canonical rules page and version {buildWeek.event.rulesVersion}
						from kickoff emails.
					</p>
					<a href={resolve('/(site)/rules')} class="btn btn-secondary mt-4 w-full">
						View competition rules <ArrowUpRight size={13} aria-hidden="true" />
					</a>
				</div>
			</div>

			<div class="border border-line bg-selected px-4 py-4">
				<div class="flex items-start gap-3">
					<Check
						class="mt-0.5 shrink-0 text-accent"
						size={15}
						strokeWidth={1.8}
						aria-hidden="true"
					/>
					<p class="text-[12px] leading-relaxed text-muted">
						<span class="text-ink">Frontend prototype.</span> Event configuration, state changes and all
						actions persist to localStorage until you reset them.
					</p>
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
			<li>
				The public page switches to the
				{buildWeek.event.lifecycle === 'progress' ? 'build-in-progress' : 'upcoming event'} state.
			</li>
			<li>You can reopen registration from Event control.</li>
		</ul>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (closeConfirm = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={confirmClose}> Confirm close </button>
	{/snippet}
</Modal>

<Modal open={reopenConfirm} title="Reopen registration?" onclose={() => (reopenConfirm = false)}>
	<div class="space-y-4">
		<p>This immediately allows new solo and team registrations.</p>
		<ul class="space-y-1.5 border border-line bg-canvas px-4 py-3 text-[13px]">
			<li>The public page switches to registration open.</li>
			<li>Existing entries and teams remain unchanged.</li>
			<li>The event’s build lifecycle is not changed.</li>
		</ul>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (reopenConfirm = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={confirmReopen}> Confirm reopen </button>
	{/snippet}
</Modal>
