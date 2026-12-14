<script lang="ts">
	import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { DEMO_ADMIN_EMAIL } from '#lib/mock/data.js';
	import { buildWeek, isValidEmail } from '#lib/services/mock-build-week.svelte.js';

	let email = $state(DEMO_ADMIN_EMAIL);
	let error = $state('');
	let requested = $state(false);

	function requestLink(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		if (!isValidEmail(email)) {
			error = 'Enter a valid organiser email address.';
			document.querySelector<HTMLElement>('#admin-email')?.focus();
			return;
		}
		requested = true;
	}

	function continueToDashboard() {
		const result = buildWeek.signInAdmin(email);
		if (result.ok) void goto(resolve('/admin/event'));
	}
</script>

<svelte:head>
	<title>Organiser sign in — Build Week</title>
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader />

	<main class="flex-1">
		<section class="shell py-10 sm:py-12 lg:py-16">
			<a href={resolve('/(site)')} class="text-action mb-8">
				<ArrowLeft size={12} aria-hidden="true" /> Back to public site
			</a>

			<div
				class="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(380px,0.9fr)] lg:gap-16"
			>
				<div>
					<p class="machine-label mb-4 flex items-center gap-2 text-accent">
						<ShieldCheck size={14} strokeWidth={1.7} aria-hidden="true" /> organiser access
					</p>
					<h1 class="display-title text-ink">
						RUN THE<br />BUILD<br />WEEK<BlinkingCursor />
					</h1>
					<p class="mt-6 max-w-[500px] text-[16px] leading-[1.7] text-muted">
						Sign in to configure the event, place solo builders into teams, review registrations,
						and keep everyone in the loop.
					</p>
					<div
						class="mt-8 max-w-[500px] border-t border-line pt-5 text-[14px] leading-[1.7] text-muted"
					>
						<p>Production access is restricted to allowlisted organiser emails.</p>
						<p>Production links are single-use and expire after 15 minutes.</p>
						<p class="mt-4 text-secondary">
							// prototype demo accepts any valid email without sending a link
						</p>
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">admin.login</span>
						<span class="font-mono text-[12px] text-secondary">
							{requested ? 'LINK READY' : 'DEMO ACCESS'}
						</span>
					</div>

					{#if requested}
						<div class="px-5 py-7 sm:px-7 sm:py-8" aria-live="polite">
							<div
								class="mb-5 flex size-10 items-center justify-center border border-accent bg-selected text-accent"
							>
								<Mail size={18} strokeWidth={1.8} aria-hidden="true" />
							</div>
							<p class="machine-label mb-2 text-accent">admin_link.requested</p>
							<h2
								class="font-display text-[clamp(1.7rem,4vw,2.1rem)] leading-none font-semibold text-ink"
							>
								Check your inbox<BlinkingCursor />
							</h2>
							<p class="mt-4 text-[15px] leading-relaxed text-muted">
								In production, a single-use link would be sent if
								<span class="text-ink">{email}</span> were an allowlisted organiser. This prototype does
								not send email.
							</p>

							<div class="mt-6 border border-dashed border-secondary/60 bg-canvas px-4 py-4">
								<p class="machine-label mb-2 text-secondary">prototype shortcut</p>
								<p class="mb-3 text-[13px] leading-relaxed text-muted">
									No email will be sent. Continue directly with the demo organiser session.
								</p>
								<button type="button" class="btn btn-primary w-full" onclick={continueToDashboard}>
									Continue to dashboard <ArrowRight size={14} aria-hidden="true" />
								</button>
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
						<form class="px-5 py-6 sm:px-7 sm:py-7" onsubmit={requestLink} novalidate>
							<h2
								class="font-display text-[clamp(1.6rem,4vw,2rem)] leading-none font-semibold text-ink"
							>
								Organiser sign in
							</h2>
							<p class="mt-3 text-[14px] leading-relaxed text-muted">
								Use the email address approved for the event team. No password required.
							</p>

							<div class="mt-6">
								<label class="field-label" for="admin-email">Organiser email address *</label>
								<input
									id="admin-email"
									class="input"
									class:is-invalid={error}
									bind:value={email}
									type="email"
									placeholder="organiser@example.com"
									autocomplete="email"
									aria-invalid={Boolean(error)}
									aria-describedby={error ? 'admin-email-error' : undefined}
								/>
								{#if error}
									<p id="admin-email-error" class="field-error" role="alert">{error}</p>
								{/if}
							</div>

							<button type="submit" class="btn btn-primary mt-5 w-full">
								Email my admin link <ArrowRight size={14} aria-hidden="true" />
							</button>

							<div class="mt-5 border-t border-line pt-5">
								<Notice tone="info">
									<span class="text-secondary">// prototype</span> Admin authentication is simulated.
									The sample email is prefilled for previewing the console.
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
