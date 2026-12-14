<script lang="ts">
	import RulesPageView from '#lib/components/public/RulesPageView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Competition rules v{data.rules.version} — Build Week</title>
	<meta
		name="description"
		content="Versioned eligibility, team formation, submission requirements, scoring criteria and code of conduct for Build Week."
	/>
</svelte:head>

<RulesPageView rules={data.rules} />
