<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';

	onMount(() => {
		buildWeek.initialize();
		if (buildWeek.adminSession) {
			void goto(resolve('/admin/event'), { replace: true });
		}
	});
</script>

<p class="machine-label p-8">opening.event_control_</p>
