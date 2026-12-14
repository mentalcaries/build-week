<script lang="ts">
	import { ArrowRight, ShieldCheck } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek, isValidEmail } from '#lib/services/mock-build-week.svelte.js';
	import type { Judge } from '#lib/types.js';

	let email = $state('');
	let error = $state('');
	let requested = $state(false);
	let matchedJudge = $state<Judge | null>(null);

	function submit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		if (!isValidEmail(email)) {
			error = 'Enter the email address that received the judge invitation.';
			document.querySelector<HTMLElement>('#judge-email')?.focus();
			return;
		}
		matchedJudge = buildWeek.requestJudgeAccess(email);
		requested = true;
	}
</script>

<svelte:head>
	<title>Judge access — Build Week</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader />

	<main class="judge-ui flex-1">
		<section class="shell py-10 sm:py-12 lg:py-16">
			<div
				class="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-16"
			>
				<div>
					<p class="machine-label mb-4 flex items-center gap-2 text-accent">
						<ShieldCheck size={14} aria-hidden="true" /> Invite-only judge access
					</p>
					<h1 class="display-title text-ink">Review<br />the<br />work_</h1>
					<p class="mt-6 max-w-[560px] text-[16px] leading-[1.7] text-muted">
						Judges are invited by the event organisers. Enter the invited email address to request
						your private magic link.
					</p>
					<div
						class="mt-8 max-w-[560px] border-t border-line pt-5 text-sm leading-relaxed text-muted"
					>
						<p>Reviews are independent and cannot be edited after confirmation.</p>
						<p class="mt-2">Judges do not see other judges’ scores or feedback before release.</p>
						<a href={resolve('/(site)/rules')} class="text-action mt-4 text-accent">
							Read the judging criteria <ArrowRight size={12} aria-hidden="true" />
						</a>
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">judge.access</span>
						<span class="font-mono text-[11px] text-secondary">MAGIC LINK</span>
					</div>

					{#if requested}
						<div class="px-5 py-7 sm:px-7 sm:py-8" aria-live="polite">
							<p class="machine-label mb-2 text-accent">request.received</p>
							<h2
								class="font-display text-[clamp(1.6rem,4vw,2rem)] leading-none font-semibold text-ink"
							>
								Check your inbox
							</h2>
							<p class="mt-4 text-sm leading-relaxed text-muted">
								If this email belongs to an invited judge, a sign-in link is on its way. The same
								response is shown for every email address.
							</p>

							<div class="mt-6 border border-dashed border-secondary/60 bg-canvas px-4 py-4">
								<p class="machine-label mb-2 text-secondary">prototype shortcut</p>
								{#if matchedJudge}
									<p class="mb-3 text-sm leading-relaxed text-muted">
										No email will be sent. Continue as
										<span class="text-ink">{matchedJudge.name}</span> to preview judging.
									</p>
									<a
										href={resolve('/judge/access/[token]', { token: matchedJudge.inviteToken })}
										class="text-action text-accent"
									>
										Open demo invitation <ArrowRight size={12} aria-hidden="true" />
									</a>
								{:else}
									<p class="text-sm leading-relaxed text-muted">
										This address is not in the prototype judge list. Ask an organiser to invite it
										first.
									</p>
								{/if}
							</div>

							<button
								type="button"
								class="btn btn-secondary mt-5 w-full"
								onclick={() => (requested = false)}
							>
								Use another email
							</button>
						</div>
					{:else}
						<form class="px-5 py-6 sm:px-7 sm:py-7" onsubmit={submit} novalidate>
							<h2
								class="font-display text-[clamp(1.55rem,4vw,2rem)] leading-none font-semibold text-ink"
							>
								Judge sign in
							</h2>
							<p class="mt-3 text-sm leading-relaxed text-muted">
								Only invited judges can request a review session. Production links are single-use
								and expire after 15 minutes; this demo link remains reusable.
							</p>
							<div class="mt-6">
								<label class="field-label" for="judge-email">Invited email address *</label>
								<input
									id="judge-email"
									class="input"
									class:is-invalid={error}
									bind:value={email}
									type="email"
									placeholder="judge@example.com"
									autocomplete="email"
									aria-invalid={Boolean(error)}
									aria-describedby={error ? 'judge-email-error' : undefined}
								/>
								{#if error}<p id="judge-email-error" class="field-error">{error}</p>{/if}
							</div>
							<button type="submit" class="btn btn-primary mt-5 w-full">
								Request my judge link <ArrowRight size={14} aria-hidden="true" />
							</button>
							<div class="mt-5">
								<Notice tone="info">
									<span class="text-secondary">Prototype:</span> invitation verification and sessions
									will be enforced by the Go API.
								</Notice>
							</div>
						</form>
					{/if}
				</div>
			</div>
		</section>
	</main>

	<PublicFooter />
</div>
