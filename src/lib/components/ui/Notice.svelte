<script lang="ts">
	import { CheckCircle2, Info, TriangleAlert } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	let {
		children,
		tone = 'info',
		title
	}: {
		children: Snippet;
		tone?: 'info' | 'success' | 'danger' | 'warning';
		title?: string;
	} = $props();

	const Icon = $derived(tone === 'success' ? CheckCircle2 : tone === 'info' ? Info : TriangleAlert);
	const toneClasses = $derived(
		{
			info: 'border-info-border bg-info-surface text-info',
			success: 'border-success-border bg-success-surface text-success',
			danger: 'border-danger-border bg-danger-surface text-danger',
			warning: 'border-warning-border bg-warning-surface text-warning'
		}[tone]
	);
</script>

<div
	class="flex items-start gap-3 border px-4 py-3 text-[14px] leading-relaxed {toneClasses}"
	role={tone === 'danger' ? 'alert' : 'status'}
>
	<Icon size={16} strokeWidth={1.7} class="mt-0.5 shrink-0" aria-hidden="true" />
	<div class="text-muted">
		{#if title}
			<strong class="mb-1 block font-semibold text-ink">{title}</strong>
		{/if}
		{@render children()}
	</div>
</div>
