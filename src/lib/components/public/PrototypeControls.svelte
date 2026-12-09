<script lang="ts">
	import { RotateCcw, SlidersHorizontal, X } from '@lucide/svelte';
	import { resolvePublicState } from '#lib/content/events.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { PublicEventState } from '#lib/types.js';
	import { humanState } from '#lib/utils/format.js';

	let open = $state(false);
	const states: PublicEventState[] = ['open', 'progress', 'upcoming', 'tba'];
	const currentState = $derived(resolvePublicState(buildWeek.event));
</script>

<div class="fixed right-3 bottom-3 z-40 max-w-[calc(100vw-24px)] sm:right-5 sm:bottom-5">
	{#if open}
		<div class="w-[310px] border border-accent bg-surface">
			<div class="flex items-center justify-between border-b border-line bg-bar px-3 py-2.5">
				<span class="machine-label text-accent">Prototype state</span>
				<button
					type="button"
					class="text-muted hover:text-ink"
					onclick={() => (open = false)}
					aria-label="Close prototype controls"
				>
					<X size={14} aria-hidden="true" />
				</button>
			</div>
			<div class="p-3">
				<p class="mb-3 text-[12px] leading-relaxed text-muted">
					Preview the public event lifecycle. Changes live only in this browser.
				</p>
				<div class="grid grid-cols-2 gap-2">
					{#each states as state (state)}
						<button
							type="button"
							class="border px-2.5 py-2 text-left text-[12px] transition-colors {currentState ===
							state
								? 'border-accent bg-selected text-accent'
								: 'border-line text-muted hover:border-muted hover:text-ink'}"
							onclick={() => buildWeek.setPublicPreview(state)}
						>
							{humanState(state)}
						</button>
					{/each}
				</div>
				<div class="mt-3 flex items-center justify-between border-t border-line pt-3">
					<span class="text-[11px] text-muted">FRONTEND ONLY</span>
					<button
						type="button"
						class="inline-flex items-center gap-1.5 text-[12px] text-muted hover:text-accent"
						onclick={() => buildWeek.reset()}
					>
						<RotateCcw size={11} aria-hidden="true" /> Reset prototype
					</button>
				</div>
			</div>
		</div>
	{:else}
		<button
			type="button"
			class="flex items-center gap-2 border border-line bg-surface px-3 py-2 font-mono text-[12px] tracking-[0.08em] text-muted uppercase transition-colors hover:border-accent hover:text-accent"
			onclick={() => (open = true)}
		>
			<SlidersHorizontal size={12} aria-hidden="true" /> Preview state
		</button>
	{/if}
</div>
