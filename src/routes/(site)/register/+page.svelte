<script lang="ts">
	import { resolve } from '$app/paths';
	import { CornerDownRight } from '@lucide/svelte';
	import CodeBuildPanel from '#lib/components/public/CodeBuildPanel.svelte';
	import EventPanel from '#lib/components/public/EventPanel.svelte';
	import PendingBuild from '#lib/components/public/PendingBuild.svelte';
	import RegistrationForm from '#lib/components/public/RegistrationForm.svelte';
	import PrototypeControls from '#lib/components/public/PrototypeControls.svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import EventStatus from '#lib/components/ui/EventStatus.svelte';
	import { eventCopy, resolvePublicState } from '#lib/content/events.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';

	const viewState = $derived(resolvePublicState(buildWeek.event));
	const content = $derived(eventCopy(buildWeek.event, viewState));
	const headline = $derived(content.headline.replace(/_$/, ''));
</script>

<svelte:head>
	<title>Register — Build Week</title>
	<meta
		name="description"
		content="Register for the current Build Week, join a team, and ship a real MVP in one week."
	/>
</svelte:head>

{#if viewState === 'tba'}
	<PendingBuild />
{:else}
	<section class="shell py-10 sm:py-12 lg:py-16" aria-labelledby="landing-title">
		<div
			class="grid items-start gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)] lg:gap-14 xl:gap-20"
		>
			<div class="min-w-0">
				<EventStatus status={content.status} solid={content.status.startsWith('●')} />

				<h1 id="landing-title" class="display-title mt-5 whitespace-pre-line text-ink">
					{headline}<BlinkingCursor />
				</h1>

				<p class="mt-6 max-w-[590px] text-[16px] leading-[1.7] whitespace-pre-line text-muted">
					{content.introduction}
				</p>
				<div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
					<a
						href={resolve('/(site)/about')}
						class="about-link inline-flex items-center gap-5 px-5 py-3 font-mono text-sm font-semibold"
					>
						What is Build Week? <span aria-hidden="true">→</span>
					</a>
					<a href={resolve('/(site)/winners')} class="text-action text-accent">
						Past winners <span aria-hidden="true">→</span>
					</a>
				</div>

				<dl class="mt-8 max-w-[590px] border-t border-line text-[14px]">
					<div class="flex items-baseline gap-3 border-b border-line py-3">
						<dt class="w-8 shrink-0 text-accent">01</dt>
						<dd class="min-w-0 flex-1 whitespace-pre-wrap">{content.duration}</dd>
					</div>
					<div class="flex items-baseline gap-3 border-b border-line py-3">
						<dt class="w-8 shrink-0 text-accent">02</dt>
						<dd class="min-w-0 flex-1 whitespace-pre-wrap">{content.dates}</dd>
					</div>
					<div class="flex items-baseline gap-3 border-b border-line py-3">
						<dt class="w-8 shrink-0 text-accent">03</dt>
						<dd class="min-w-0 flex-1 whitespace-pre-wrap">{content.scope}</dd>
					</div>
				</dl>

				<div class="mt-8 max-w-[590px]">
					{#if content.panel.action === 'register'}
						<CodeBuildPanel />
					{:else}
						<p class="text-[14px] leading-[1.7] whitespace-pre-line text-muted">
							{content.guidance}
						</p>
						<p class="mt-5 text-[14px] text-secondary">{content.signature}</p>
					{/if}
				</div>
			</div>

			<div class="min-w-0 lg:sticky lg:top-8">
				{#if content.panel.action === 'register'}
					<div class="panel">
						<div class="panel-header">
							<div class="flex items-center gap-2 text-accent">
								<CornerDownRight size={14} strokeWidth={1.7} aria-hidden="true" />
								<span class="machine-label text-accent">registration</span>
							</div>
							<span class="font-mono text-[12px] text-secondary">[ 01 / 01 ]</span>
						</div>
						<div class="border-b border-line px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
							<p class="machine-label mb-2 text-secondary">{content.filename}</p>
							<h2
								class="font-display text-[clamp(1.55rem,4vw,2rem)] leading-none font-semibold text-ink"
							>
								{content.panel.heading}<span class="text-accent"></span>
							</h2>
							<p class="mt-2 text-[14px] leading-relaxed text-muted">{content.panel.explanation}</p>
						</div>
						<RegistrationForm />
					</div>
				{:else}
					<EventPanel event={buildWeek.event} />
				{/if}
			</div>
		</div>
	</section>
{/if}

<PrototypeControls />

<style>
	.about-link {
		color: var(--color-accent);
		border: 1px solid var(--color-accent);
		background: color-mix(in srgb, var(--color-accent) 12%, transparent);
		transition: background 150ms ease;
	}
	.about-link:hover {
		background: color-mix(in srgb, var(--color-accent) 22%, transparent);
	}
	.about-link:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 4px;
	}
</style>
