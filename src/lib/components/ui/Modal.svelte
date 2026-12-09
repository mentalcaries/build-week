<script lang="ts">
	import { X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';

	type Props = {
		open: boolean;
		title: string;
		children: Snippet;
		footer?: Snippet;
		onclose: () => void;
	};

	let { open, title, children, footer, onclose }: Props = $props();
	let dialog = $state<HTMLDialogElement>();
	const titleId = $props.id();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	});
</script>

<dialog
	bind:this={dialog}
	class="m-auto w-[min(calc(100%-32px),520px)] border border-line bg-surface p-0 text-ink"
	aria-labelledby={titleId}
	{onclose}
	oncancel={(event) => {
		event.preventDefault();
		onclose();
	}}
	onclick={(event) => {
		if (event.target === dialog) onclose();
	}}
>
	<div class="flex items-center justify-between gap-4 border-b border-line bg-bar px-5 py-3">
		<h2 id={titleId} class="font-mono text-[13px] font-semibold tracking-[0.1em] uppercase">
			{title}
		</h2>
		<button
			type="button"
			class="flex size-8 items-center justify-center text-muted transition-colors hover:bg-surface hover:text-ink"
			onclick={onclose}
			aria-label="Close dialog"
		>
			<X size={15} strokeWidth={1.6} aria-hidden="true" />
		</button>
	</div>

	<div class="px-5 py-5 text-[15px] leading-relaxed text-muted">
		{@render children()}
	</div>

	{#if footer}
		<div
			class="flex flex-col-reverse gap-2 border-t border-line bg-canvas px-5 py-4 sm:flex-row sm:justify-end"
		>
			{@render footer()}
		</div>
	{/if}
</dialog>
