<script lang="ts">
	import '../../routes/layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount, type Snippet } from 'svelte';
	import { theme } from '#lib/stores/theme.svelte.js';

	let { children }: { children: Snippet } = $props();

	onMount(() => theme.initialize());
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
