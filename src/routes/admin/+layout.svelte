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
		<AdminHeader {buildWeek} email={buildWeek.adminSession.email}>
			{#snippet signOut(Icon)}
				<button
					type="button"
					class="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-danger"
					aria-label="Sign out"
					onclick={() => {
						buildWeek.signOutAdmin();
						void goto(resolve('/admin/login'), { replace: true });
					}}
				>
					<Icon size={12} aria-hidden="true" /> <span class="hidden sm:inline">Sign out</span>
				</button>
			{/snippet}
		</AdminHeader>
		<AdminNav />
		{#if buildWeek.event.completedAt}
			<div
				class="border-b border-line bg-warning-surface px-4 py-2 text-center text-[12px] text-warning"
			>
				Viewing a completed event archive. Changes are disabled; results emails can still be resent.
				<a href={resolve('/admin/events')} class="text-action ml-1">Back to events</a>
			</div>
		{/if}
		<main class="flex-1">
			{@render children()}
		</main>
		<footer class="border-t border-line bg-canvas">
			<div
				class="shell flex flex-col gap-2 py-4 text-[11px] tracking-[0.1em] text-muted uppercase sm:flex-row sm:items-center sm:justify-between"
			>
				<span>BUILD WEEK / ORGANISER CONSOLE</span>
			</div>
		</footer>
	</div>
{:else}
	<div class="flex min-h-screen items-center justify-center bg-canvas">
		<p class="machine-label">Opening organiser console…</p>
	</div>
{/if}
