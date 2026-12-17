<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';
	import { PROTOTYPE_STORAGE_KEY, buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { theme } from '#lib/stores/theme.svelte.js';

	let { children }: LayoutProps = $props();

	buildWeek.initialize();
	theme.initialize();

	onMount(() => {
		const handleStorage = (event: StorageEvent) => {
			if (event.key === PROTOTYPE_STORAGE_KEY) buildWeek.syncFromStorage();
		};
		window.addEventListener('storage', handleStorage);
		return () => window.removeEventListener('storage', handleStorage);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<p class="bg-bar px-4 py-2 text-center text-xs text-secondary print:hidden">
	Preview only · Changes stay on this device. No emails are sent.
</p>
{@render children()}
