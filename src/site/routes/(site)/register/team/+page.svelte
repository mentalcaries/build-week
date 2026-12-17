<script lang="ts">
	import WholeTeamRegistration from '#lib/components/public/WholeTeamRegistration.svelte';
	import { registration } from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#key data.registration.id}
	<WholeTeamRegistration
		registrationOpen={data.teamsOpen}
		registerWholeTeam={registration(data.registration.id).registerWholeTeam}
		showSubmissions={false}
		shareable
	/>
{/key}
