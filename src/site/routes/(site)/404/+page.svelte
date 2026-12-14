<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>Page not found — Build Week</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="shell py-16 sm:py-24">
	<p class="machine-label mb-5 text-accent">404</p>
	<h1 class="page-title text-ink">Page not found</h1>
	<p class="mt-5 text-muted">The page you’re looking for isn’t available.</p>
	<a href={resolve('/(site)')} class="btn btn-primary mt-8">Return home →</a>
</section>
