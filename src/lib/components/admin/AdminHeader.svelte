<script lang="ts">
	import { LogOut } from '@lucide/svelte';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
</script>

<header class="border-b border-line bg-canvas">
	<div class="shell flex min-h-16 items-center justify-between gap-4 py-3">
		<a
			href={resolve('/admin/event')}
			class="shrink-0 font-display text-[15px] font-bold tracking-[0.06em] text-ink transition-colors hover:text-accent"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK <span class="text-muted">/ ADMIN</span>
		</a>

		<div class="flex shrink-0 items-center gap-3">
			<span class="hidden text-[12px] text-muted sm:inline">
				<span class="text-accent">{buildWeek.adminSession?.email ?? 'organiser'}</span>
			</span>
			<button
				type="button"
				class="inline-flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-danger"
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
