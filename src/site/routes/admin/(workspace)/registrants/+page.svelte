<script lang="ts">
	import { resolve } from '$app/paths';
	import RegistrantsPage from '#lib/components/admin/RegistrantsPage.svelte';
	import { rosterManagement } from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const selected = $derived(data.workspace.activeEvent);
</script>

{#if selected}
	{#key selected.id}
		<RegistrantsPage buildWeek={rosterManagement(selected)} showMessages={false} />
	{/key}
{:else}
	<section class="shell py-10">
		<h1 class="page-title">Registrants</h1>
		<a class="btn btn-primary mt-5" href={resolve('/admin/events')}>Create an event</a>
	</section>
{/if}
