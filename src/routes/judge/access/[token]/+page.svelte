<script lang="ts">
	import { ArrowRight, Check, ShieldCheck } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const judge = $derived(buildWeek.judges.find((entry) => entry.inviteToken === params.token));
	let error = $state('');

	function acceptInvite() {
		const result = buildWeek.acceptJudgeInvite(params.token);
		if (!result.ok) {
			error = result.message ?? 'This invitation could not be accepted.';
			return;
		}
		void goto(resolve('/judge'));
	}
</script>

<svelte:head>
	<title>Judge invitation — Build Week</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader />
	<main class="judge-ui flex flex-1 items-center py-10 lg:py-16">
		<section class="shell">
			<div class="panel mx-auto max-w-[620px]">
				<div class="panel-header">
					<span class="machine-label text-accent">judge.invitation</span>
					<span class="font-mono text-[11px] text-secondary">DEMO TOKEN</span>
				</div>
				<div class="px-5 py-7 sm:px-8 sm:py-9">
					{#if judge}
						<div
							class="mb-5 flex size-11 items-center justify-center border border-accent bg-selected text-accent"
						>
							<ShieldCheck size={21} aria-hidden="true" />
						</div>
						<p class="machine-label mb-3 text-accent">Invitation found</p>
						<h1
							class="font-display text-[clamp(2rem,6vw,3rem)] leading-none font-semibold text-ink"
						>
							Join the judging panel_
						</h1>
						<p class="mt-5 text-sm leading-relaxed text-muted">
							<span class="text-ink">{judge.name}</span> has been invited to review Build Week submissions.
							Accepting creates a private judge session.
						</p>
						<div class="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Judge</p>
								<p class="text-sm text-ink">{judge.name}</p>
							</div>
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Email</p>
								<p class="text-sm text-ink">{judge.email}</p>
							</div>
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Access</p>
								<p class="text-sm text-ink">Independent judge review</p>
							</div>
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Link status</p>
								<p class="text-sm text-accent">Demo / reusable</p>
							</div>
						</div>

						{#if error}<p class="field-error" role="alert">{error}</p>{/if}
						<button type="button" class="btn btn-primary mt-6 w-full" onclick={acceptInvite}>
							<Check size={14} aria-hidden="true" /> Accept and start reviewing
						</button>

						<div class="mt-5">
							<Notice tone="info">
								Explicit acceptance prevents an email scanner from consuming a production link. This
								demo invitation is reusable; the Go API will enforce single use, expiry and a secure
								HttpOnly session cookie.
							</Notice>
						</div>
					{:else}
						<div
							class="mb-5 flex size-11 items-center justify-center border border-warning-border bg-warning-surface text-warning"
						>
							<ShieldCheck size={21} aria-hidden="true" />
						</div>
						<p class="machine-label mb-3 text-warning">Invitation unavailable</p>
						<h1
							class="font-display text-[clamp(2rem,6vw,3rem)] leading-none font-semibold text-ink"
						>
							This link is invalid_
						</h1>
						<p class="mt-5 text-sm leading-relaxed text-muted">
							The invitation may have expired, been revoked, or already been used. Request a new
							link from the judge access page.
						</p>
						<a href={resolve('/judge/access')} class="btn btn-secondary mt-6 w-full">
							Request another link <ArrowRight size={14} aria-hidden="true" />
						</a>
					{/if}
				</div>
			</div>
		</section>
	</main>
	<PublicFooter />
</div>
