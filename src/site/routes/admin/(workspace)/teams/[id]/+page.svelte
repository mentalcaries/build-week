<script lang="ts">
	import { resolve } from '$app/paths';
	import TeamPage from '#lib/components/admin/TeamPage.svelte';
	import { rosterManagement } from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
	const selected = $derived(data.workspace.activeEvent);
</script>

{#if selected}
	{#key params.id}
		<TeamPage buildWeek={rosterManagement(selected)} teamId={params.id} showProject={false} />
	{/key}
{:else}
	<section class="shell py-10">
		<h1 class="page-title">Teams</h1>
		<a class="btn btn-primary mt-5" href={resolve('/admin/events')}>Create an event</a>
	</section>
{/if}
