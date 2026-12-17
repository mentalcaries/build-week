<script lang="ts">
	import { resolve } from '$app/paths';
	import TeamsPage from '#lib/components/admin/TeamsPage.svelte';
	import { rosterManagement } from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const selected = $derived(data.workspace.activeEvent);
</script>

{#if selected}
	{#key selected.id}
		<TeamsPage buildWeek={rosterManagement(selected)} />
	{/key}
{:else}
	<section class="shell py-10">
		<h1 class="page-title">Teams</h1>
		<a class="btn btn-primary mt-5" href={resolve('/admin/events')}>Create an event</a>
	</section>
{/if}
