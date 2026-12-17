<script lang="ts">
	let {
		title,
		description,
		canonicalPath
	}: {
		title: string;
		description: string;
		canonicalPath?: `/${string}`;
	} = $props();

	const origin = 'https://buildweek.nauthstar.com';
	const canonicalUrl = $derived(canonicalPath && new URL(canonicalPath, origin).href);
	const imageUrl = `${origin}/brand/build-week-og.png`;
	const imageAlt = 'Build Week by TripleTen';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if canonicalUrl}
		<link rel="canonical" href={canonicalUrl} />
		<meta property="og:type" content="website" />
		<meta property="og:site_name" content="Build Week" />
		<meta property="og:url" content={canonicalUrl} />
		<meta property="og:title" content={title} />
		<meta property="og:description" content={description} />
		<meta property="og:image" content={imageUrl} />
		<meta property="og:image:type" content="image/png" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={imageAlt} />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content={title} />
		<meta name="twitter:description" content={description} />
		<meta name="twitter:image" content={imageUrl} />
		<meta name="twitter:image:alt" content={imageAlt} />
	{/if}
</svelte:head>
