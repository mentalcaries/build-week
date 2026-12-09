<script lang="ts">
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
</script>

<footer class="mt-auto border-t border-line bg-canvas">
	<div class="shell flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
		<span class="machine-label">BUILD WEEK / COMMUNITY BUILD WEEK</span>
		<div class="flex items-center justify-between gap-4 sm:justify-end">
			<span class="text-[12px] text-muted">FRONTEND PROTOTYPE</span>
			<ThemeToggle />
		</div>
	</div>
</footer>
