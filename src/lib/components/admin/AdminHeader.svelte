<script lang="ts">
	import { LogOut } from '@lucide/svelte';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import type { EventManagement } from '#lib/services/management.js';

	let {
		buildWeek,
		email,
		signOut
	}: {
		buildWeek: Pick<EventManagement, 'events' | 'activeEventId' | 'switchEvent'>;
		email: string;
		signOut: Snippet<[typeof LogOut]>;
	} = $props();
	let switching = $state(false);
	let error = $state('');
	const selectableEvents = $derived(
		buildWeek.events.filter((event) => !event.completedAt || event.id === buildWeek.activeEventId)
	);

	async function selectEvent(event: Event & { currentTarget: HTMLSelectElement }) {
		const select = event.currentTarget;
		switching = true;
		error = '';
		try {
			const result = await buildWeek.switchEvent(select.value);
			if (result.ok) await goto(resolve('/admin/events'));
			else {
				select.value = buildWeek.activeEventId;
				error = result.message ?? 'Could not switch events. Try again.';
			}
		} finally {
			switching = false;
		}
	}
</script>

<header class="border-b border-line bg-canvas">
	<div class="shell flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
		<a
			href={resolve('/admin/events')}
			class="shrink-0 font-display text-[15px] font-bold tracking-[0.06em] text-ink transition-colors hover:text-accent"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK <span class="text-muted">/ ADMIN</span>
		</a>

		<div class="flex flex-1 flex-wrap items-center justify-end gap-3">
			{#if selectableEvents.length}<label
					class="order-3 flex w-full items-center gap-2 text-[11px] text-muted sm:order-none sm:w-auto"
				>
					<span class="machine-label hidden lg:inline">Active event</span>
					<select
						class="select w-full max-w-none py-1 text-[12px] sm:max-w-[290px]"
						aria-label="Active event"
						value={buildWeek.activeEventId}
						disabled={switching}
						onchange={selectEvent}
					>
						{#each selectableEvents as event (event.id)}
							<option value={event.id}>
								{event.event.name}{event.completedAt ? ' · complete' : ''}
							</option>
						{/each}
					</select>
				</label>{/if}
			<span class="hidden text-[12px] text-muted sm:inline">
				<span class="text-accent">{email}</span>
			</span>
			{@render signOut(LogOut)}
			<ThemeToggle />
			{#if error}<p class="w-full text-right text-sm text-danger" role="alert">{error}</p>{/if}
		</div>
	</div>
</header>
