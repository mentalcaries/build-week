<script lang="ts">
	import ParticipantsPage from '#lib/components/admin/ParticipantsPage.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';

	const profiles = $derived(buildWeek.historicalParticipants());
</script>

<ParticipantsPage {profiles} />
