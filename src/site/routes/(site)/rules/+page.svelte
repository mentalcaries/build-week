<script lang="ts">
	import RulesPageView from '#lib/components/public/RulesPageView.svelte';
	import { currentRules } from '#lib/content/rules.js';
</script>

<svelte:head>
	<title>Competition rules — Build Week</title>
	<meta
		name="description"
		content="Eligibility, team formation, submission requirements, scoring criteria and code of conduct for Build Week."
	/>
</svelte:head>

<RulesPageView rules={currentRules} />
