<script lang="ts">
	import { ArrowUpRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';

	let {
		admin = false,
		route = 'community / build-week'
	}: {
		admin?: boolean;
		route?: string;
	} = $props();
</script>

<header class="border-b border-line bg-canvas">
	<div class="shell flex min-h-16 items-center justify-between gap-4 py-3">
		<a
			href={resolve('/(site)')}
			class="shrink-0 font-display text-[15px] font-bold tracking-[0.06em] text-ink transition-colors hover:text-accent"
			aria-label="Build Week home"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK
		</a>

		<span class="machine-label hidden text-center md:block">{route}</span>

		<div class="flex shrink-0 items-center gap-3">
			{#if !admin}
				<a
					href={resolve('/admin/login')}
					class="text-action whitespace-nowrap"
					aria-label="Admin login"
				>
					<span class="hidden sm:inline">[ admin login</span>
					<span class="sm:hidden">[ admin</span>
					<ArrowUpRight size={11} strokeWidth={1.7} aria-hidden="true" /> ]
				</a>
			{/if}
			<ThemeToggle hideLabelOnMobile />
		</div>
	</div>
</header>
