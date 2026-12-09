<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	const items = [
		{ label: 'Event', href: '/admin/event' },
		{ label: 'Registrants', href: '/admin/registrants' },
		{ label: 'Teams', href: '/admin/teams' },
		{ label: 'Messages', href: '/admin/messages' }
	] as const;

	const current = $derived(page.url.pathname);
</script>

<nav class="border-b border-line bg-bar" aria-label="Admin navigation">
	<div class="shell no-scrollbar flex overflow-x-auto">
		{#each items as item (item.href)}
			{@const active =
				current === item.href || (item.href !== '/admin/event' && current.startsWith(item.href))}
			<a
				href={resolve(item.href)}
				class="flex min-h-11 shrink-0 items-center gap-2 border-r border-line px-4 text-[13px] transition-colors first:border-l {active
					? 'bg-selected text-accent'
					: 'text-muted hover:bg-surface hover:text-ink'}"
				aria-current={active ? 'page' : undefined}
			>
				{active ? '>' : ' '}
				{item.label}
			</a>
		{/each}
	</div>
</nav>
