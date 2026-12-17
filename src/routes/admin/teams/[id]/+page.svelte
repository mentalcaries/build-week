<script lang="ts">
	import TeamPage from '#lib/components/admin/TeamPage.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
</script>

<TeamPage {buildWeek} teamId={params.id} />
