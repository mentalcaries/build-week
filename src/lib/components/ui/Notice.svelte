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
</script>

<div
	class:border-danger-border={tone === 'danger'}
	class:bg-danger-surface={tone === 'danger'}
	class:text-danger={tone === 'danger'}
	class:border-accent={tone === 'success' || tone === 'warning'}
	class:bg-selected={tone === 'success' || tone === 'warning'}
	class="flex items-start gap-3 border border-line bg-bar px-4 py-3 text-[14px] leading-relaxed text-muted"
	role={tone === 'danger' ? 'alert' : 'status'}
>
	<Icon size={15} strokeWidth={1.6} class="mt-0.5 shrink-0" aria-hidden="true" />
	<div>
		{#if title}
			<strong class="mb-1 block font-medium text-ink">{title}</strong>
		{/if}
		{@render children()}
	</div>
</div>
