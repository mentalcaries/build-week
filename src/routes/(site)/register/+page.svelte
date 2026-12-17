<script lang="ts">
	import EventRegistration from '#lib/components/public/EventRegistration.svelte';
	import PrototypeControls from '#lib/components/public/PrototypeControls.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { IndividualRegistrationInput } from '#lib/types.js';

	function registerIndividual(input: IndividualRegistrationInput) {
		return buildWeek.registerIndividual(input);
	}
</script>

<EventRegistration event={buildWeek.event} {registerIndividual} />
<PrototypeControls />
