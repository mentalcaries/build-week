<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import AdminHeader from '#lib/components/admin/AdminHeader.svelte';
	import AdminNav from '#lib/components/admin/AdminNav.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const isLogin = $derived(page.url.pathname === '/admin/login');

	onMount(() => {
		buildWeek.initialize();
		if (!isLogin && !buildWeek.adminSession) {
			void goto(resolve('/admin/login'), { replace: true });
		}
	});

	$effect(() => {
		if (buildWeek.initialized && !isLogin && !buildWeek.adminSession) {
			void goto(resolve('/admin/login'), { replace: true });
		}
	});
</script>

{#if isLogin}
	{@render children()}
{:else if buildWeek.adminSession}
	<div class="flex min-h-screen flex-col bg-canvas">
		<AdminHeader />
		<AdminNav />
		<main class="flex-1">
			{@render children()}
		</main>
		<footer class="border-t border-line bg-canvas">
			<div
				class="shell flex flex-col gap-2 py-4 text-[11px] tracking-[0.1em] text-muted uppercase sm:flex-row sm:items-center sm:justify-between"
			>
				<span>BUILD WEEK / ORGANISER CONSOLE</span>
				<span>FRONTEND PROTOTYPE / LOCAL DATA</span>
			</div>
		</footer>
	</div>
{:else}
	<div class="flex min-h-screen items-center justify-center bg-canvas">
		<p class="machine-label">restoring.admin_session_</p>
	</div>
{/if}
