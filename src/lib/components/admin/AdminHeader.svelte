<script lang="ts">
	import { LogOut } from '@lucide/svelte';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';

	const selectableEvents = $derived(
		buildWeek.events.filter((event) => !event.completedAt || event.id === buildWeek.activeEventId)
	);
</script>

<header class="border-b border-line bg-canvas">
	<div class="shell flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
		<a
			href={resolve('/admin/event')}
			class="shrink-0 font-display text-[15px] font-bold tracking-[0.06em] text-ink transition-colors hover:text-accent"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK <span class="text-muted">/ ADMIN</span>
		</a>

		<div class="flex flex-1 flex-wrap items-center justify-end gap-3">
			<label
				class="order-3 flex w-full items-center gap-2 text-[11px] text-muted sm:order-none sm:w-auto"
			>
				<span class="machine-label hidden lg:inline">active.event</span>
				<select
					class="select w-full max-w-none py-1 text-[12px] sm:max-w-[290px]"
					aria-label="Active event"
					value={buildWeek.activeEventId}
					onchange={(event) => {
						buildWeek.switchEvent(event.currentTarget.value);
						window.location.assign(resolve('/admin/events'));
					}}
				>
					{#each selectableEvents as event (event.id)}
						<option value={event.id}>
							{event.event.name}{event.completedAt ? ' · complete' : ''}
						</option>
					{/each}
				</select>
			</label>
			<span class="hidden text-[12px] text-muted sm:inline">
				<span class="text-accent">{buildWeek.adminSession?.email ?? 'organiser'}</span>
			</span>
			<button
				type="button"
				class="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-danger"
				aria-label="Sign out"
				onclick={() => {
					buildWeek.signOutAdmin();
					void goto(resolve('/admin/login'), { replace: true });
				}}
			>
				<LogOut size={12} aria-hidden="true" /> <span class="hidden sm:inline">Sign out</span>
			</button>
			<ThemeToggle />
		</div>
	</div>
</header>
