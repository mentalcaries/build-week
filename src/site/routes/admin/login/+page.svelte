<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from '@lucide/svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	const error = $derived(form?.error ?? data.error);
	const email = $derived(form?.email ?? '');
</script>

<svelte:head>
	<title>Organiser sign in — Build Week</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader showArchive={false} />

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
						Use your organiser email address to sign in. No password needed.
					</p>
				</div>

				<div class="panel">
					{#if data.sent}
						<div class="px-5 py-7 sm:px-7 sm:py-8" aria-live="polite">
							<div
								class="mb-5 flex size-10 items-center justify-center border border-accent bg-selected text-accent"
							>
								<Mail size={18} strokeWidth={1.8} aria-hidden="true" />
							</div>
							<h2
								class="font-display text-[clamp(1.7rem,4vw,2.1rem)] leading-none font-semibold text-ink"
							>
								Check your inbox<BlinkingCursor />
							</h2>
							<p class="mt-4 text-[15px] leading-relaxed text-muted">
								If that address belongs to a Build Week organiser, a single-use sign-in link is on
								its way. It expires in 15 minutes.
							</p>
							<p class="mt-3 text-[13px] leading-relaxed text-muted">
								Not there? Check your spam folder, or request a fresh link below.
							</p>

							<a href={resolve('/admin/login')} class="btn btn-secondary mt-6 w-full">
								Use another email
							</a>
						</div>
					{:else}
						<form
							class="px-5 py-6 sm:px-7 sm:py-7"
							method="POST"
							use:enhance={() => {
								submitting = true;
								return async ({ update }) => {
									await update();
									submitting = false;
								};
							}}
						>
							<h2
								class="font-display text-[clamp(1.6rem,4vw,2rem)] leading-none font-semibold text-ink"
							>
								Organiser sign in
							</h2>
							<p class="mt-3 text-[14px] leading-relaxed text-muted">
								We’ll email you a single-use link that expires in 15 minutes.
							</p>

							{#if !data.configured && !error}
								<div class="mt-5">
									<Notice tone="info">
										<span>Sign-in is temporarily unavailable. Please try again later.</span>
									</Notice>
								</div>
							{/if}

							<div class="mt-6">
								<label class="field-label" for="admin-email">Organiser email address *</label>
								<input
									id="admin-email"
									class="input"
									class:is-invalid={Boolean(error)}
									name="email"
									value={email}
									type="email"
									placeholder="you@your-domain.com"
									autocomplete="email"
									inputmode="email"
									required
									aria-invalid={Boolean(error)}
									aria-describedby={error ? 'admin-email-error' : undefined}
								/>
								{#if error}
									<p id="admin-email-error" class="field-error" role="alert">{error}</p>
								{/if}
							</div>

							<button type="submit" class="btn btn-primary mt-5 w-full" disabled={submitting}>
								{submitting ? 'Requesting link…' : 'Email my sign-in link'}
								{#if !submitting}
									<ArrowRight size={14} aria-hidden="true" />
								{/if}
							</button>
						</form>
					{/if}
				</div>
			</div>
		</section>
	</main>

	<PublicFooter showArchive={false} />
</div>
