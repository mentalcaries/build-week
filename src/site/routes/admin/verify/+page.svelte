<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { ArrowRight, KeyRound, ShieldAlert } from '@lucide/svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';

	const token = $derived(page.url.searchParams.get('token') ?? '');
	const validToken = $derived(/^[A-Za-z0-9_-]{20,128}$/.test(token));
</script>

<svelte:head>
	<title>Finish signing in — Build Week</title>
	<meta name="robots" content="noindex, nofollow" />
	<!-- Keep the tokenised URL out of cross-origin referrers while preserving a same-origin Origin on the confirmation POST. -->
	<meta name="referrer" content="same-origin" />
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader showArchive={false} />

	<main class="flex flex-1 items-center">
		<section class="shell py-10 sm:py-12">
			<div class="mx-auto max-w-[640px]">
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">Organiser sign-in</span>
					</div>

					{#if validToken}
						<div class="px-5 py-7 sm:px-9 sm:py-9">
							<div
								class="mb-5 flex size-10 items-center justify-center border border-accent bg-selected text-accent"
							>
								<KeyRound size={18} strokeWidth={1.8} aria-hidden="true" />
							</div>
							<h1
								class="font-display text-[clamp(1.9rem,5vw,2.7rem)] leading-none font-semibold text-ink"
							>
								ONE CLICK AWAY<BlinkingCursor />
							</h1>
							<p class="mt-5 text-[15px] leading-[1.7] text-muted">
								Confirm below to finish signing in to the Build Week organiser console.
							</p>

							<!--
								Confirmation is a POST form action, not a GET hyperlink, so link scanners
								that follow links on this landing page cannot consume the single-use token.
							-->
							<form method="POST" action="/admin/verify/confirm" class="mt-7">
								<input type="hidden" name="token" value={token} />
								<button type="submit" class="btn btn-primary w-full sm:w-auto">
									Continue to organiser console <ArrowRight size={14} aria-hidden="true" />
								</button>
							</form>

							<p class="mt-6 border-t border-line pt-5 text-[12px] leading-relaxed text-muted">
								This link can only be used once and expires 15 minutes after it was requested. If
								you didn’t request it, close this page.
							</p>
						</div>
					{:else}
						<div class="px-5 py-7 sm:px-9 sm:py-9">
							<div
								class="mb-5 flex size-10 items-center justify-center border border-danger-border bg-danger-surface text-danger"
							>
								<ShieldAlert size={18} strokeWidth={1.8} aria-hidden="true" />
							</div>
							<h1
								class="font-display text-[clamp(1.9rem,5vw,2.7rem)] leading-none font-semibold text-ink"
							>
								LINK NOT VALID
							</h1>
							<p class="mt-5 text-[15px] leading-[1.7] text-muted">
								This sign-in link is incomplete, expired, or has already been used. Request a new
								link to continue.
							</p>
							<a href={resolve('/admin/login')} class="btn btn-primary mt-7">
								Request a new link <ArrowRight size={14} aria-hidden="true" />
							</a>
						</div>
					{/if}
				</div>
			</div>
		</section>
	</main>

	<PublicFooter showArchive={false} />
</div>
