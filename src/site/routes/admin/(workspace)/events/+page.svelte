<script lang="ts">
	import EventsPage from '#lib/components/admin/EventsPage.svelte';
	import { eventManagement } from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const buildWeek = eventManagement(() => data.workspace);
</script>

<EventsPage {buildWeek} />
