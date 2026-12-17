<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	let {
		hasEvent = true,
		showLaterFeatures = true
	}: { hasEvent?: boolean; showLaterFeatures?: boolean } = $props();
	const items = [
		{ label: 'Events', href: '/admin/events' },
		{ label: 'Event settings', href: '/admin/event' },
		{ label: 'Registrants', href: '/admin/registrants' },
		{ label: 'Teams', href: '/admin/teams' },
		{ label: 'Participants', href: '/admin/participants' },
		{ label: 'Email', href: '/admin/messages' },
		{ label: 'Judging', href: '/admin/judging' }
	] as const;

	const current = $derived(page.url.pathname);
</script>

<nav class="border-b border-line bg-bar" aria-label="Admin navigation">
	<div class="shell flex flex-wrap sm:flex-nowrap">
		{#each items.filter((item, index) => index === 0 || (hasEvent && (showLaterFeatures || index < 5))) as item (item.href)}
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
