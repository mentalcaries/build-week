<script lang="ts">
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
</script>

<svelte:head>
	<title>Registration opens soon — Build Week</title>
	<meta
		name="description"
		content="Build Week registration opens soon. Event dates are to be announced."
	/>
</svelte:head>

<section class="shell py-16 sm:py-24" aria-labelledby="registration-title">
	<p class="machine-label mb-5 text-accent">Next Build Week</p>
	<h1 id="registration-title" class="display-title text-ink">
		Registration<br />opens soon.<BlinkingCursor />
	</h1>
	<p class="mt-7 max-w-[600px] text-lg leading-relaxed text-muted">Event dates to be announced.</p>
	<p class="mt-4 max-w-[600px] leading-relaxed text-muted">
		In the meantime, find out what Build Week is about and read the competition rules.
	</p>
	<div class="mt-8 flex flex-wrap gap-5">
		<a href={resolve('/(site)/about')} class="btn btn-primary">About Build Week →</a>
		<a href={resolve('/(site)/rules')} class="btn btn-secondary">Read the rules</a>
	</div>
</section>
