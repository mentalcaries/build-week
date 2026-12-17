<script lang="ts">
	import EventRegistration from '#lib/components/public/EventRegistration.svelte';
	import PrototypeControls from '#lib/components/public/PrototypeControls.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { IndividualRegistrationInput } from '#lib/types.js';

	function registerIndividual(input: IndividualRegistrationInput) {
		return buildWeek.registerIndividual(input);
	}
</script>

<svelte:head>
	<title>{buildWeek.event.name} — Build Week</title>
	<meta
		name="description"
		content="Register for the current Build Week, join a team, and ship a real MVP in one week."
	/>
</svelte:head>

<EventRegistration event={buildWeek.event} {registerIndividual} />
<PrototypeControls />
