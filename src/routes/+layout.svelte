<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { theme } from '#lib/stores/theme.svelte.js';

	let { children }: LayoutProps = $props();

	buildWeek.initialize();
	theme.initialize();

	onMount(() => {
		const handleStorage = (event: StorageEvent) => {
			if (event.key === 'build-week-prototype-v1') buildWeek.syncFromStorage();
		};
		window.addEventListener('storage', handleStorage);
		return () => window.removeEventListener('storage', handleStorage);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
