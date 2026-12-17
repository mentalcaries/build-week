<script lang="ts">
	import WholeTeamRegistration from '#lib/components/public/WholeTeamRegistration.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { WholeTeamRegistrationInput } from '#lib/types.js';

	function registerWholeTeam(input: WholeTeamRegistrationInput) {
		const result = buildWeek.registerWholeTeam(input);
		const team = buildWeek.teams.find(({ id }) => id === result.teamId);
		return {
			...result,
			teamName: team?.name,
			teamCode: team?.code,
			members: team ? buildWeek.registrants.filter(({ teamId }) => teamId === team.id) : []
		};
	}
</script>

<WholeTeamRegistration
	registrationOpen={buildWeek.event.registrationState === 'open'}
	{registerWholeTeam}
/>
