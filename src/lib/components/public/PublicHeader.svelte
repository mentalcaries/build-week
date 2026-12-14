<script lang="ts">
	import { resolve } from '$app/paths';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';

	let { showArchive = true }: { showArchive?: boolean } = $props();
</script>

<header class="border-b border-line bg-canvas print:hidden">
	<div class="shell flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
		<a
			href={resolve('/(site)')}
			class="shrink-0 font-display text-[15px] font-bold tracking-[0.06em] text-ink transition-colors hover:text-accent"
			aria-label="Build Week home"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK
		</a>

		<nav class="flex flex-1 flex-wrap items-center justify-end gap-x-4 gap-y-2" aria-label="Public">
			<a href={resolve('/(site)')} class="text-action whitespace-nowrap">Home</a>
			<a href={resolve('/(site)/about')} class="text-action whitespace-nowrap">About</a>
			<a href={resolve('/(site)/rules')} class="text-action whitespace-nowrap">Rules</a>
			{#if showArchive}
				<a href={resolve('/(site)/winners')} class="text-action whitespace-nowrap">Past winners</a>
			{/if}
			<ThemeToggle />
		</nav>
	</div>
</header>
