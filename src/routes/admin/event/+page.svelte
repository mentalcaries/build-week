<script lang="ts">
	import EventSettings from '#lib/components/admin/EventSettings.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
</script>

{#key buildWeek.activeEventId}
	<EventSettings {buildWeek} preview={buildWeek} />
{/key}
