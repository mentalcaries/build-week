<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import JudgeHeader from '#lib/components/judge/JudgeHeader.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const isAccessRoute = $derived(page.url.pathname.startsWith('/judge/access'));

	onMount(() => {
		buildWeek.initialize();
		if (!isAccessRoute && !buildWeek.judgeSession) {
			void goto(resolve('/judge/access'), { replace: true });
		}
	});

	$effect(() => {
		if (buildWeek.initialized && !isAccessRoute && !buildWeek.judgeSession) {
			void goto(resolve('/judge/access'), { replace: true });
		}
	});
</script>

{#if isAccessRoute}
	{@render children()}
{:else if buildWeek.judgeSession}
	<div class="flex min-h-screen flex-col bg-canvas">
		<JudgeHeader />
		<main class="judge-ui flex-1">
			{@render children()}
		</main>
		<footer class="border-t border-line bg-canvas print:hidden">
			<div
				class="shell flex flex-col gap-2 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"
			>
				<span>BUILD WEEK / INDEPENDENT JUDGING</span>
				<span>Judges cannot see other judges’ scores before release.</span>
			</div>
		</footer>
	</div>
{:else}
	<div class="flex min-h-screen items-center justify-center bg-canvas">
		<p class="machine-label">checking.judge_session_</p>
	</div>
{/if}
