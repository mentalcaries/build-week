<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { theme } from '#lib/stores/theme.svelte.js';
</script>

<button
	type="button"
	class="inline-flex size-8 items-center justify-center border border-transparent text-muted transition-colors hover:border-line hover:text-accent"
	onclick={() => theme.toggle()}
	aria-label={`Switch to ${theme.current === 'dark' ? 'light' : 'dark'} mode`}
	title={`Switch to ${theme.current === 'dark' ? 'light' : 'dark'} mode`}
>
	{#if theme.current === 'dark'}
		<Moon size={13} strokeWidth={1.6} aria-hidden="true" />
	{:else}
		<Sun size={13} strokeWidth={1.6} aria-hidden="true" />
	{/if}
</button>
