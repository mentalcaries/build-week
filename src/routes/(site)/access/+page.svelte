<script lang="ts">
	import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek, isValidEmail } from '#lib/services/mock-build-week.svelte.js';
	import type { ParticipantAccessLink } from '#lib/types.js';

	let email = $state('');
	let error = $state('');
	let sent = $state(false);
	let demoLink = $state<ParticipantAccessLink | null>(null);

	const accessTeam = $derived.by(() => {
		const teamId = demoLink?.teamId;
		return teamId ? buildWeek.teams.find((team) => team.id === teamId) : undefined;
	});

	function submit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		if (!isValidEmail(email)) {
			error = 'Enter the email address you used to register.';
			document.querySelector<HTMLElement>('#access-email')?.focus();
			return;
		}
		const result = buildWeek.requestParticipantLink(email);
		demoLink = result.token ? buildWeek.getParticipantAccessLink(result.token) : null;
		sent = true;
		email = '';
	}
</script>

<svelte:head>
	<title>Request a submission link — Build Week</title>
</svelte:head>

<section class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)')} class="text-action mb-8">
		<ArrowLeft size={12} aria-hidden="true" /> Back to build week
	</a>

	<div class="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-16">
		<div>
			<p class="machine-label mb-4 flex items-center gap-2 text-accent">
				<ShieldCheck size={14} strokeWidth={1.7} aria-hidden="true" /> member access / no password required
			</p>
			<h1 class="display-title text-ink">
				YOUR TEAM.<br />YOUR<br />PROJECT<BlinkingCursor />
			</h1>
			<p class="mt-6 max-w-[540px] text-[16px] leading-[1.7] text-muted">
				Get a private link to your team’s submission form. Use the email address you registered
				with—no new account needed.
			</p>

			<div
				class="mt-8 max-w-[540px] border-t border-line pt-5 text-[14px] leading-[1.7] text-muted"
			>
				<p>Only registered team members can submit.</p>
				<p>The form is linked to your team automatically.</p>
				<p class="mt-4 text-secondary">// verified email. private submission.</p>
			</div>
		</div>

		<div class="panel min-w-0">
			<div class="panel-header">
				<span class="machine-label text-accent">submission.access</span>
				<span class="font-mono text-[12px] text-secondary">NO ACCOUNT NEEDED</span>
			</div>

			{#if sent}
				<div class="px-5 py-7 sm:px-7 sm:py-8" aria-live="polite">
					<div
						class="mb-5 flex size-10 items-center justify-center border border-accent bg-selected text-accent"
					>
						<Mail size={18} strokeWidth={1.8} aria-hidden="true" />
					</div>
					<p class="machine-label mb-2 text-accent">request.received</p>
					<h2
						class="font-display text-[clamp(1.6rem,4vw,2rem)] leading-none font-semibold text-ink"
					>
						Check your inbox<BlinkingCursor />
					</h2>
					<p class="mt-4 text-[15px] leading-relaxed text-muted">
						If this email belongs to a registered team, a submission link is on its way. The same
						response is shown for every address.
					</p>

					<div class="mt-6 border border-dashed border-secondary/60 bg-canvas px-4 py-4">
						<p class="machine-label mb-2 text-secondary">prototype shortcut</p>
						{#if demoLink}
							<p class="mb-3 text-[13px] leading-relaxed text-muted">
								No email will be sent. Continue as <span class="text-ink">{demoLink.name}</span> for
								<span class="text-ink">{accessTeam?.name ?? 'your team'}</span> to preview the team-scoped
								submission flow. This demo link expires after 15 minutes and can only be used once.
							</p>
							<a
								href={resolve('/(site)/access/[token]', { token: demoLink.token })}
								class="text-action text-accent"
							>
								Open demo link <ArrowRight size={12} aria-hidden="true" />
							</a>
						{:else}
							<p class="text-[13px] leading-relaxed text-muted">
								No matching prototype registration was found. The production API returns the same
								generic response for every email address.
							</p>
						{/if}
					</div>

					<button
						type="button"
						class="btn btn-secondary mt-5 w-full"
						onclick={() => (sent = false)}
					>
						Request another link
					</button>
				</div>
			{:else}
				<form class="px-5 py-6 sm:px-7 sm:py-7" onsubmit={submit} novalidate>
					<h2
						class="font-display text-[clamp(1.55rem,4vw,2rem)] leading-none font-semibold text-ink"
					>
						Email me a private link
					</h2>
					<p class="mt-3 text-[14px] leading-relaxed text-muted">
						We’ll email a single-use link if this address belongs to a registered team. It expires
						after 15 minutes.
					</p>

					<div class="mt-6">
						<label class="field-label" for="access-email">Registered email address *</label>
						<input
							id="access-email"
							class="input"
							class:is-invalid={error}
							bind:value={email}
							type="email"
							placeholder="you@example.com"
							autocomplete="email"
							aria-invalid={Boolean(error)}
							aria-describedby={error ? 'access-email-error' : undefined}
						/>
						{#if error}
							<p id="access-email-error" class="field-error" role="alert">{error}</p>
						{/if}
					</div>

					<button type="submit" class="btn btn-primary mt-5 w-full">
						Email my submission link <ArrowRight size={14} aria-hidden="true" />
					</button>

					<p class="mt-4 text-[12px] leading-relaxed text-muted">
						Wrong email or no team yet? Contact the organiser.
					</p>

					<div class="mt-6 border-t border-line pt-5">
						<Notice tone="info">
							<span class="text-secondary">// prototype</span> The access request is simulated.
							{buildWeek.registrants.length} sample registrations are available in the local admin data.
						</Notice>
					</div>
				</form>
			{/if}
		</div>
	</div>
</section>
