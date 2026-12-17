<script lang="ts">
	import EventsPage from '#lib/components/admin/EventsPage.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
</script>

<EventsPage {buildWeek} preview />
