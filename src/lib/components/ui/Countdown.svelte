<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';

	let {
		target,
		compact = false,
		label = 'Countdown to the next build',
		completeText = 'Build start reached',
		asOf
	}: {
		target: string;
		compact?: boolean;
		label?: string;
		completeText?: string;
		asOf?: number;
	} = $props();
	let now = $state(untrack(() => asOf ?? Date.now()));

	onMount(() => {
		const mountedAt = performance.now();
		const timer = window.setInterval(() => {
			now = asOf === undefined ? Date.now() : asOf + performance.now() - mountedAt;
		}, 1000);
		return () => window.clearInterval(timer);
	});

	const parts = $derived.by(() => {
		const targetTime = new Date(target).getTime();
		const delta = Number.isFinite(targetTime) ? Math.max(0, targetTime - now) : 0;
		const totalSeconds = Math.ceil(delta / 1000);

		return {
			days: Math.floor(totalSeconds / 86400),
			hours: Math.floor((totalSeconds % 86400) / 3600),
			minutes: Math.floor((totalSeconds % 3600) / 60),
			seconds: totalSeconds % 60,
			complete: delta === 0
		};
	});

	const units = $derived([
		{ label: 'Days', value: parts.days },
		{ label: 'Hours', value: parts.hours },
		{ label: 'Minutes', value: parts.minutes },
		{ label: 'Seconds', value: parts.seconds }
	]);
	const pad = (value: number) => String(value).padStart(2, '0');
</script>

<div
	class:compact
	class="countdown border border-line bg-canvas px-2.5 py-4 sm:px-4"
	aria-label={label}
>
	{#if parts.complete}
		<p class="font-display text-xl font-semibold text-accent uppercase">
			{completeText}<BlinkingCursor />
		</p>
	{:else}
		<div class="countdown-grid font-mono leading-none font-medium text-accent">
			{#each units as unit, index (unit.label)}
				<div class="grid justify-items-center gap-2">
					<span class="tracking-[0.08em] tabular-nums">{pad(unit.value)}</span>
					<span
						class="unit-label leading-tight font-normal tracking-[0.04em] text-muted uppercase sm:tracking-[0.12em]"
					>
						{unit.label}
					</span>
				</div>
				{#if index < units.length - 1}
					<span class="text-muted" aria-hidden="true">:</span>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	.countdown {
		container-type: inline-size;
	}

	.countdown-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(max-content, 1fr) auto) minmax(max-content, 1fr);
		align-items: start;
		font-size: clamp(1.0625rem, 7.5cqi, 1.8rem);
	}

	.unit-label {
		font-size: clamp(0.625rem, 4cqi, 0.6875rem);
	}

	.compact {
		border: 0;
		padding: 0;
		background: transparent;
	}
</style>
