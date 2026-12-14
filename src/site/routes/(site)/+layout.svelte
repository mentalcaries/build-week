<script lang="ts">
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader showArchive={false} />
	<main class="flex-1">
		{@render children()}
	</main>
	<PublicFooter showArchive={false} prototype={false} />
</div>
