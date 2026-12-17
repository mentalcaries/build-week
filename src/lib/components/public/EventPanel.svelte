<script lang="ts">
	import { ArrowRight, CalendarClock, ShieldCheck } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Countdown from '#lib/components/ui/Countdown.svelte';
	import type { EventConfig } from '#lib/types.js';
	import { eventCopy, resolvePublicState } from '#lib/content/events.js';
	import { zonedDateTimeToDate } from '#lib/utils/format.js';

	let { event, showSubmissions = true }: { event: EventConfig; showSubmissions?: boolean } =
		$props();
	const viewState = $derived(resolvePublicState(event));
	const content = $derived(eventCopy(event, viewState));
	const countdownTarget = $derived(
		zonedDateTimeToDate(event.buildStart, event.timezone)?.toISOString() ?? ''
	);
</script>

<div class="panel">
	<div class="panel-header">
		<div class="flex items-center gap-2 text-accent">
			{#if content.panel.action === 'access'}
				<ShieldCheck size={15} strokeWidth={1.6} aria-hidden="true" />
			{:else}
				<CalendarClock size={15} strokeWidth={1.6} aria-hidden="true" />
			{/if}
			<span class="machine-label text-accent">
				{content.panel.action === 'access' ? 'member access' : 'event status'}
			</span>
		</div>
		<span class="font-mono text-[12px] text-secondary">{content.filename}</span>
	</div>

	<div class="px-5 py-6 sm:px-6 sm:py-7">
		<h2 class="font-display text-[clamp(1.55rem,4vw,2rem)] leading-[1.05] font-semibold text-ink">
			{content.panel.heading}
			{#if content.panel.heading.endsWith('starts in')}
				<span class="text-accent"><BlinkingCursor /></span>
			{/if}
		</h2>

		{#if viewState === 'upcoming' && countdownTarget}
			<div class="mt-5">
				<Countdown target={countdownTarget} />
			</div>
			<p class="mt-4 text-[14px] leading-relaxed text-muted">{content.panel.explanation}</p>
		{:else}
			<p class="mt-4 text-[14px] leading-relaxed text-muted">
				{!showSubmissions && content.panel.action === 'access'
					? 'Registration is closed for this event.'
					: content.panel.explanation}
			</p>
		{/if}

		{#if content.panel.action === 'access' && showSubmissions}
			<a href={resolve('/(site)/access')} class="btn btn-primary mt-6 w-full">
				Get my submission link <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
			</a>
			<p class="mt-3 text-center text-[12px] text-muted">No account or password needed.</p>
			{#if viewState === 'progress'}
				<p class="mt-4 border-t border-line pt-3 text-center text-[12px] text-secondary">
					// new registrations are closed
				</p>
			{/if}
		{:else if viewState === 'complete'}
			<a href={resolve('/(site)/winners')} class="btn btn-primary mt-6 w-full">
				View event winners <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
			</a>
		{:else if viewState === 'upcoming' || viewState === 'tba'}
			<div class="mt-6 border border-line bg-canvas px-4 py-3">
				<p class="machine-label mb-1">
					{event.registrationState === 'closed'
						? 'Registration closed'
						: viewState === 'upcoming' && event.buildStart
							? 'Registration opens soon'
							: 'Stay tuned'}
				</p>
				<p class="text-[13px] text-muted">
					{event.registrationState === 'closed'
						? 'This event is no longer accepting registrations.'
						: viewState === 'upcoming' && event.buildStart
							? 'Check back soon to register your team or join individually.'
							: 'Registration details will follow when the next event is announced.'}
				</p>
			</div>
		{/if}
	</div>
</div>
