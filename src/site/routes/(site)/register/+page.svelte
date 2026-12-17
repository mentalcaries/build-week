<script lang="ts">
	import PendingBuild from '#lib/components/public/PendingBuild.svelte';
	import EventRegistration from '#lib/components/public/EventRegistration.svelte';
	import { registration } from '#lib/services/management-client.js';
	import { refreshAt } from '#lib/services/refresh-at.js';
	import { zonedDateTimeToDate } from '#lib/utils/format.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const current = $derived(data.registration);
	const event = $derived(current?.event);
	const kickoff = $derived(event && zonedDateTimeToDate(event.buildStart, event.timezone));
	const end = $derived(event && zonedDateTimeToDate(event.buildEnd, event.timezone));
	const ended = $derived(Boolean(current && end && current.now >= end.getTime()));
	const showEvent = $derived(
		event?.registrationState === 'open' || event?.lifecycle === 'progress'
	);

	$effect(() => {
		if (!current) return;
		const next =
			current.opensAt ?? (event?.lifecycle === 'progress' ? end : kickoff)?.toISOString();
		if (next && Date.parse(next) > current.now) return refreshAt(next, current.now);
	});
</script>

<svelte:head>
	{#if !showEvent}
		<title>Registration opens soon — Build Week</title>
		<meta name="description" content="Check when registration opens for the next Build Week." />
	{/if}
</svelte:head>

{#if current && showEvent}
	{#key current.id}
		<EventRegistration
			event={current.event}
			registerIndividual={registration(current.id).registerIndividual}
			showArchive={false}
			showSubmissions={false}
			{ended}
		/>
	{/key}
{:else}
	<PendingBuild
		opensAt={current?.opensAt}
		asOf={current?.now}
		closed={event?.registrationState === 'closed'}
	/>
{/if}
