<script lang="ts">
	import TeamsPage from '#lib/components/admin/TeamsPage.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
</script>

<TeamsPage {buildWeek} />
