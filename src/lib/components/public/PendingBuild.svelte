<script lang="ts">
	import { CalendarClock } from '@lucide/svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Countdown from '#lib/components/ui/Countdown.svelte';
	import EventStatus from '#lib/components/ui/EventStatus.svelte';
	import { pendingBuild as content } from '#lib/content/events.js';
	import { EVENT_TIME_ZONE, formatEventDateTime } from '#lib/utils/format.js';
	import CodeBuildPanel from './CodeBuildPanel.svelte';

	let {
		opensAt,
		asOf,
		closed = false
	}: { opensAt?: string | null; asOf?: number; closed?: boolean } = $props();
</script>

<section class="shell py-10 lg:py-14" aria-labelledby="landing-title">
	<div class="grid items-start gap-10 lg:grid-cols-[1.24fr_1fr] lg:gap-16">
		<div class="min-w-0">
			<EventStatus status={opensAt || closed ? '○ REGISTRATION CLOSED' : content.status} />
			<h1 id="landing-title" class="display-title mt-6 whitespace-pre-line text-ink">
				{content.headline.replace(/_$/, '')}<BlinkingCursor />
			</h1>
			<p class="mt-7 text-base leading-[1.7] text-muted">
				{opensAt || closed
					? 'A week to build something of your own, together.'
					: content.introduction}
			</p>
			<ul
				class="mt-6 space-y-3 border-y border-line py-5 text-[13px] text-muted *:whitespace-pre-wrap"
			>
				<li class="text-accent">{content.duration}</li>
				<li>{content.dates}</li>
				<li>{content.scope}</li>
			</ul>
			<div class="mt-7">
				<CodeBuildPanel />
			</div>
			<p class="mt-7 text-sm leading-6 whitespace-pre-line text-muted">{content.guidance}</p>
			<p class="mt-6 text-xs text-secondary">{content.signature}</p>
		</div>
		<aside class="min-w-0 border border-line" aria-labelledby="pending-title">
			<div class="bg-surface px-6 py-4 text-[13px] text-secondary">{content.filename}</div>
			<div class="p-6 sm:p-7">
				<CalendarClock class="text-accent" size={32} strokeWidth={1.7} aria-hidden="true" />
				<h2
					id="pending-title"
					class="mt-6 font-display text-[28px] leading-tight font-semibold text-ink"
				>
					{opensAt
						? 'Registration opens in'
						: closed
							? 'Registration is closed'
							: content.panel.heading}
				</h2>
				{#if opensAt}
					<div class="mt-5">
						{#key asOf}
							<Countdown
								target={opensAt}
								{asOf}
								label="Countdown to registration opening"
								completeText="Opening registration"
							/>
						{/key}
					</div>
				{/if}
				<p class="mt-6 text-sm leading-6 text-muted">
					{#if opensAt}
						Registration opens <time datetime={opensAt}>
							{formatEventDateTime(opensAt, EVENT_TIME_ZONE)} ET
						</time>.
					{:else if closed}
						This event isn’t accepting new entries right now.
					{:else}
						{content.panel.explanation}
					{/if}
				</p>
				{#if !closed}<p class="mt-6 text-xs text-muted">// registration is not open yet</p>{/if}
			</div>
		</aside>
	</div>
</section>

<style>
	.display-title {
		font-size: clamp(2rem, 11vw, 4rem);
		letter-spacing: normal;
		line-height: 1.05;
	}
</style>
