<script lang="ts">
	let { status, solid = false }: { status: string; solid?: boolean } = $props();
	const label = $derived(status.replace(/^[●○]\s*/, ''));
</script>

<span
	class:font-medium={solid}
	class="inline-flex items-center gap-2 font-mono text-[12px] tracking-[0.1em] text-accent uppercase"
>
	<span class:status-dot={solid} class:status-ring={!solid} aria-hidden="true"></span>
	{label}
</span>
