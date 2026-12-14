<script lang="ts">
	import { resolve } from '$app/paths';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';

	let { showArchive = true, prototype = true }: { showArchive?: boolean; prototype?: boolean } =
		$props();
</script>

<footer class="mt-auto border-t border-line bg-canvas print:hidden">
	<div class="shell flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex flex-wrap items-center gap-4">
			<a href={resolve('/(site)/rules')} class="text-action">Competition rules</a>
			{#if showArchive}
				<a href={resolve('/(site)/winners')} class="text-action">Past winners</a>
			{/if}
		</div>
		<div class="flex items-center justify-between gap-4 sm:justify-end">
			{#if prototype}
				<span class="text-[12px] text-muted">FRONTEND PROTOTYPE</span>
			{/if}
			<ThemeToggle />
		</div>
	</div>
</footer>
