<script lang="ts">
	import PageMetadata from '#lib/components/public/PageMetadata.svelte';
	import RulesPageView from '#lib/components/public/RulesPageView.svelte';
	import { currentRules } from '#lib/content/rules.js';
</script>

<PageMetadata
	title="Competition rules — Build Week"
	description="Eligibility, team formation, submission requirements, scoring criteria and code of conduct for Build Week."
	canonicalPath="/rules"
/>

<RulesPageView rules={currentRules} />
