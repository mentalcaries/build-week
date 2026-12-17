<script lang="ts">
	import ParticipantsPage from '#lib/components/admin/ParticipantsPage.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<ParticipantsPage profiles={data.workspace.profiles} showResults={false} />
