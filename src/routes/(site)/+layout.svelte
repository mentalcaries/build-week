<script lang="ts">
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader />
	<main class="flex-1">
		{@render children()}
	</main>
	<PublicFooter />
</div>
