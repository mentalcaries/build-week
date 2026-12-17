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

	const pad = (value: number) => String(value).padStart(2, '0');
</script>

<div class:compact class="border border-line bg-canvas px-4 py-4" aria-label={label}>
	{#if parts.complete}
		<p class="font-display text-xl font-semibold text-accent uppercase">
			{completeText}<BlinkingCursor />
		</p>
	{:else}
		<div
			class="flex items-baseline gap-2 font-mono text-[clamp(1.35rem,4vw,1.8rem)] font-medium tracking-[0.08em] text-accent"
		>
			<span>{pad(parts.days)}</span><span class="text-muted">:</span>
			<span>{pad(parts.hours)}</span><span class="text-muted">:</span>
			<span>{pad(parts.minutes)}</span><span class="text-muted">:</span>
			<span>{pad(parts.seconds)}</span>
		</div>
		<div
			class="mt-2 grid grid-cols-4 gap-2 text-center text-[11px] tracking-[0.12em] text-muted uppercase"
		>
			<span>Days</span><span>Hours</span><span>Minutes</span><span>Seconds</span>
		</div>
	{/if}
</div>

<style>
	.compact {
		border: 0;
		padding: 0;
		background: transparent;
	}
</style>
