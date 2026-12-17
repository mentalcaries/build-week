<script lang="ts">
	import { resolve } from '$app/paths';
	import EventSettings from '#lib/components/admin/EventSettings.svelte';
	import type { EventDetails } from '#lib/services/management.js';
	import {
		publishEvent,
		saveEvent,
		setRegistrationOpen,
		useRegistrationSchedule
	} from '#lib/services/management-client.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const selected = $derived(data.workspace.activeEvent);
</script>

{#if selected}
	{@const eventId = selected.id}
	{#key eventId}
		<EventSettings
			buildWeek={{
				event: selected.event,
				activeEventId: eventId,
				updateEvent: (details: EventDetails) => saveEvent(eventId, details),
				setRegistrationOpen: (open: boolean) => setRegistrationOpen(eventId, open)
			}}
			publication={selected.schedule && {
				schedule: selected.schedule,
				publish: () => publishEvent(eventId),
				useSchedule: () => useRegistrationSchedule(eventId)
			}}
		/>
	{/key}
{:else}
	<section class="shell py-10">
		<h1 class="page-title">Event settings</h1>
		<a class="btn btn-primary mt-5" href={resolve('/admin/events')}>Create an event</a>
	</section>
{/if}
