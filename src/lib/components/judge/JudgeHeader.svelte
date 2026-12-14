<script lang="ts">
	import { LogOut } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';

	const judge = $derived(
		buildWeek.judges.find((entry) => entry.id === buildWeek.judgeSession?.judgeId) ?? null
	);
</script>

<header class="border-b border-line bg-canvas">
	<div class="shell flex min-h-16 items-center justify-between gap-4 py-3">
		<a
			href={resolve('/judge')}
			class="shrink-0 font-display text-[16px] font-bold tracking-[0.02em] text-ink transition-colors hover:text-accent"
		>
			<span class="text-accent">&gt;_</span> BUILD WEEK <span class="text-muted">/ JUDGE</span>
		</a>

		<div class="flex shrink-0 items-center gap-3">
			<span class="hidden text-sm text-muted sm:inline">{judge?.name ?? 'Judge'}</span>
			<button
				type="button"
				class="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-danger"
				aria-label="Sign out"
				onclick={() => {
					buildWeek.signOutJudge();
					void goto(resolve('/judge/access'), { replace: true });
				}}
			>
				<LogOut size={13} aria-hidden="true" />
				<span class="hidden sm:inline">Sign out</span>
			</button>
			<ThemeToggle />
		</div>
	</div>
</header>
