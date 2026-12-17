<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import PublicFooter from '#lib/components/public/PublicFooter.svelte';
	import PublicHeader from '#lib/components/public/PublicHeader.svelte';

	const isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{isNotFound ? 'Page not found' : 'Something went wrong'} — Build Week</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="flex min-h-screen flex-col bg-canvas">
	<PublicHeader showArchive={false} />

	<main class="flex-1">
		<section class="shell py-16 sm:py-24">
			<p class="machine-label mb-5 text-accent">{page.status}</p>
			<h1 class="page-title text-ink">
				{isNotFound ? 'Page not found' : 'Something went wrong'}
			</h1>
			<p class="mt-5 text-muted">
				{isNotFound
					? 'The page you’re looking for isn’t available.'
					: 'The request could not be completed. Please try again.'}
			</p>
			<a href={resolve('/(site)')} class="btn btn-primary mt-8">Return home →</a>
		</section>
	</main>

	<PublicFooter showArchive={false} prototype={false} />
</div>
