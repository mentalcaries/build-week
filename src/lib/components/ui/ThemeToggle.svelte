<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { theme } from '#lib/stores/theme.svelte.js';

	let {
		compact = false,
		hideLabelOnMobile = false
	}: { compact?: boolean; hideLabelOnMobile?: boolean } = $props();
</script>

<button
	type="button"
	class="inline-flex min-h-8 items-center gap-2 border border-transparent px-1 text-[13px] text-muted transition-colors hover:border-line hover:text-accent"
	onclick={() => theme.toggle()}
	aria-label={`Switch to ${theme.current === 'dark' ? 'light' : 'dark'} mode`}
	title={`Switch to ${theme.current === 'dark' ? 'light' : 'dark'} mode`}
>
	{#if theme.current === 'dark'}
		<Moon size={13} strokeWidth={1.6} aria-hidden="true" />
	{:else}
		<Sun size={13} strokeWidth={1.6} aria-hidden="true" />
	{/if}
	{#if !compact}
		<span class={hideLabelOnMobile ? 'hidden sm:inline' : ''}>[ {theme.current} mode ]</span>
	{/if}
</button>
