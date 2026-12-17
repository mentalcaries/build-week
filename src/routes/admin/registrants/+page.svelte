<script lang="ts">
	import RegistrantsPage from '#lib/components/admin/RegistrantsPage.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
</script>

<RegistrantsPage {buildWeek} />
