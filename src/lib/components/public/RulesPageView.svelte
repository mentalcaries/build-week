<script lang="ts">
	import { ArrowUp, Printer } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import type { RulesDocument } from '#lib/content/rules.js';

	let { rules }: { rules: RulesDocument } = $props();

	function printRules() {
		window.print();
	}
</script>

<section id="top" class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)/register')} class="text-action mb-7">
		<span aria-hidden="true">←</span> Back to Build Week
	</a>

	<header class="border-b border-line pb-7">
		<div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="machine-label mb-3 text-accent">Build Week / official rules</p>
				<h1 class="page-title text-ink">Competition rules</h1>
				<p class="mt-3 max-w-[650px] text-muted">
					Read the competition rules and judging criteria before registering or beginning
					development.
				</p>
			</div>
			<div class="shrink-0 sm:text-right">
				<p class="text-sm text-ink">Version {rules.version}</p>
				<p class="mt-1 text-sm text-muted">Updated {rules.updatedAt}</p>
			</div>
		</div>
		<div class="mt-5 flex flex-wrap items-center gap-3 print:hidden">
			<button type="button" class="btn btn-secondary" onclick={printRules}>
				<Printer size={14} aria-hidden="true" /> Print rules
			</button>
			<a href={resolve('/(site)/register')} class="text-action">Return to event</a>
		</div>
	</header>

	<div class="mt-8 grid items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
		<aside class="lg:sticky lg:top-8 print:hidden">
			<details class="lg:open border border-line bg-surface" open>
				<summary
					class="cursor-pointer px-4 py-3 text-sm font-semibold text-ink lg:pointer-events-none"
				>
					On this page
				</summary>
				<nav aria-label="On this page" class="border-t border-line px-3 py-3">
					<ol class="space-y-1 text-sm">
						{#each rules.toc as item (item.id)}
							<li class:pl-4={item.level === 3}>
								<a
									href="#{item.id}"
									class="block border-l border-transparent py-1 pl-3 leading-snug text-muted transition-colors hover:border-accent hover:text-ink"
								>
									{item.title}
								</a>
							</li>
						{/each}
					</ol>
				</nav>
			</details>
		</aside>

		<article class="rules-prose max-w-[780px] min-w-0" aria-label="Competition rules">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- canonical repository Markdown is trusted and parsed at build time -->
			{@html rules.html}
			<div class="mt-10 border-t border-line pt-5 print:hidden">
				<a href="#top" class="text-action">
					<ArrowUp size={13} aria-hidden="true" /> Back to top
				</a>
			</div>
		</article>
	</div>
</section>
