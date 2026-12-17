<script lang="ts">
	import AdminHeader from '#lib/components/admin/AdminHeader.svelte';
	import AdminNav from '#lib/components/admin/AdminNav.svelte';
	import { eventManagement } from '#lib/services/management-client.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	const buildWeek = eventManagement(() => data.workspace);
</script>

<svelte:head>
	<title>Organiser console — Build Week</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<AdminHeader {buildWeek} email={data.organiser.email}>
		{#snippet signOut(Icon)}
			<form method="POST" action="/admin/logout">
				<button type="submit" class="btn btn-secondary !px-3 !py-1.5 text-[12px]">
					<Icon size={13} aria-hidden="true" /> Sign out
				</button>
			</form>
		{/snippet}
	</AdminHeader>
	<AdminNav hasEvent={Boolean(data.workspace.activeEvent)} showLaterFeatures={false} />

	<main class="flex-1">
		{@render children()}
	</main>
</div>
