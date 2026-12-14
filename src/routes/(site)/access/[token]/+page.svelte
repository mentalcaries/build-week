<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, ShieldCheck } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	let error = $state('');

	const accessLink = $derived(buildWeek.getParticipantAccessLink(params.token));
	const team = $derived(
		accessLink?.teamId ? buildWeek.teams.find((entry) => entry.id === accessLink.teamId) : undefined
	);

	function acceptLink() {
		const result = buildWeek.redeemParticipantAccessLink(params.token);
		if (!result.ok) {
			error = result.message ?? 'This link could not be used.';
			return;
		}
		void goto(resolve('/(site)/submit'));
	}
</script>

<svelte:head>
	<title>Confirm submission access — Build Week</title>
</svelte:head>

<section class="shell flex min-h-[calc(100vh-129px)] items-center py-10 lg:py-16">
	<div class="mx-auto w-full max-w-[600px]">
		<div class="panel">
			<div class="panel-header">
				<span class="machine-label text-accent">
					{accessLink ? 'submission.access / confirmed' : 'submission.access / unavailable'}
				</span>
				<span class="font-mono text-[12px] text-secondary">DEMO TOKEN</span>
			</div>

			<div class="px-5 py-7 sm:px-8 sm:py-9">
				{#if accessLink}
					<div
						class="mb-5 flex size-11 items-center justify-center border border-accent bg-selected text-accent"
					>
						{#if team}
							<Check size={21} strokeWidth={2} aria-hidden="true" />
						{:else}
							<ShieldCheck size={21} strokeWidth={1.8} aria-hidden="true" />
						{/if}
					</div>
					<p class="machine-label mb-3 flex items-center gap-2 text-accent">
						<ShieldCheck size={12} aria-hidden="true" />
						{team ? 'Identity verified' : 'No team assignment'}
					</p>
					<h1
						class="font-display text-[clamp(2rem,6vw,3rem)] leading-none font-semibold text-ink uppercase"
					>
						{#if team}
							You’re on<br />the team<BlinkingCursor />
						{:else}
							No team<br />yet<BlinkingCursor />
						{/if}
					</h1>
					<p class="mt-5 text-[15px] leading-relaxed text-muted">
						{#if team}
							This private link is linked to <span class="text-ink">{team.name}</span>. Continue to
							the team’s submission form as {accessLink.name}.
						{:else}
							<span class="text-ink">{accessLink.name}</span> is registered, but the organiser has not
							placed them in a team yet. A submission cannot be opened until that assignment is made.
						{/if}
					</p>

					<div class="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
						<div class="bg-canvas px-4 py-3">
							<p class="machine-label mb-1">Registered team</p>
							<p class="text-[14px] text-ink">{team?.name ?? 'Unassigned'}</p>
						</div>
						<div class="bg-canvas px-4 py-3">
							<p class="machine-label mb-1">Team id</p>
							<p class="text-[14px] text-ink">{team?.code ?? '—'}</p>
						</div>
						<div class="bg-canvas px-4 py-3">
							<p class="machine-label mb-1">Signed in as</p>
							<p class="text-[14px] text-ink">{accessLink.name}</p>
						</div>
						<div class="bg-canvas px-4 py-3">
							<p class="machine-label mb-1">Link status</p>
							<p class="text-[14px] text-accent">Demo / single use</p>
						</div>
					</div>

					{#if error}<p class="field-error" role="alert">{error}</p>{/if}
					{#if team}
						<button type="button" class="btn btn-primary mt-6 w-full" onclick={acceptLink}>
							Accept link and open submission <ArrowRight size={14} aria-hidden="true" />
						</button>
					{:else}
						<a href={resolve('/(site)/access')} class="btn btn-secondary mt-6 w-full">
							<ArrowLeft size={13} aria-hidden="true" /> Request another link
						</a>
					{/if}

					<div class="mt-5">
						<Notice tone="info">
							This demo token expires after 15 minutes and is consumed only when you accept it. The
							Go API will issue the secure HttpOnly participant session.
						</Notice>
					</div>
				{:else}
					<div
						class="mb-5 flex size-11 items-center justify-center border border-warning-border bg-warning-surface text-warning"
					>
						<ShieldCheck size={21} aria-hidden="true" />
					</div>
					<p class="machine-label mb-3 text-warning">Link unavailable</p>
					<h1
						class="font-display text-[clamp(2rem,6vw,3rem)] leading-none font-semibold text-ink uppercase"
					>
						This link is<br />invalid<BlinkingCursor />
					</h1>
					<p class="mt-5 text-[15px] leading-relaxed text-muted">
						The submission link may have expired, already been used, or been revoked. Request a
						fresh link using your registered email.
					</p>
					<a href={resolve('/(site)/access')} class="btn btn-secondary mt-6 w-full">
						<ArrowLeft size={13} aria-hidden="true" /> Request another link
					</a>
				{/if}
			</div>
		</div>
	</div>
</section>
