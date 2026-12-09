<script lang="ts">
	import { ArrowRight, Check, Mail, MessageSquare, Send, Users } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';

	type Recipient = { value: string; label: string; target: string };

	const recipients = $derived<Recipient[]>([
		{ value: 'all', label: 'All registered participants', target: 'All registered participants' },
		...buildWeek.teams.map((team) => {
			const members = buildWeek.registrants.filter((registrant) => registrant.teamId === team.id);
			return {
				value: `team:${team.id}`,
				label: `${team.name} — ${members.length} ${members.length === 1 ? 'team member' : 'team members'}`,
				target: team.name
			};
		}),
		...buildWeek.registrants.map((registrant) => ({
			value: `person:${registrant.id}`,
			label: `${registrant.name} — ${registrant.email}`,
			target: registrant.email
		}))
	]);

	let recipientValue = $state('all');
	let body = $state('');
	let error = $state('');
	let feedback = $state('');

	const selectedRecipient = $derived(
		recipients.find((recipient) => recipient.value === recipientValue) ?? recipients[0]
	);

	onMount(() => {
		const to = page.url.searchParams.get('to');
		if (!to) return;
		const match = recipients.find(
			(recipient) =>
				recipient.target.toLowerCase() === to.toLowerCase() ||
				recipient.label.toLowerCase().includes(to.toLowerCase())
		);
		if (match) recipientValue = match.value;
	});

	function applyTemplate(template: 'assignment' | 'submission' | 'dates') {
		body = {
			assignment:
				'You’re on a team for Build Week. Introduce yourself, agree on an idea, and start planning what you’ll build.',
			submission:
				'Project submissions are open. Open your private submission link, save a draft, and submit before the organiser closes submissions.',
			dates:
				'The Build Week schedule has been updated. Open the public event page to see the latest build start and end dates.'
		}[template];
	}

	function send(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		feedback = '';

		if (!body.trim()) {
			error = 'Write a message first.';
			return;
		}

		const recipient = selectedRecipient;
		const result = buildWeek.sendMessage({
			recipient: recipient.target,
			target: recipient.target,
			body: body.trim()
		});

		if (!result.ok) {
			error = result.errors?.body ?? result.message ?? 'The message could not be sent.';
			return;
		}

		feedback = `Message recorded for ${recipient.label}. No email was sent in this prototype.`;
		body = '';
	}
</script>

<svelte:head>
	<title>Messages — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6">
		<p class="machine-label mb-2">organiser.console / messages</p>
		<h1 class="page-title text-ink">message.compose<span class="text-accent">_</span></h1>
		<p class="mt-3 max-w-[650px] text-[14px] leading-relaxed text-muted">
			Keep participants informed. Send a note to one person, a team, or everyone registered.
		</p>
	</div>

	{#if feedback}
		<div class="mb-5" aria-live="polite"><Notice tone="success">{feedback}</Notice></div>
	{/if}

	<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.72fr)]">
		<div class="panel">
			<div class="panel-header">
				<span class="machine-label flex items-center gap-2 text-accent">
					<MessageSquare size={13} aria-hidden="true" /> [ new message ]
				</span>
				<span class="font-mono text-[11px] text-muted">LOCAL OUTBOX</span>
			</div>

			<form class="px-5 py-5 sm:px-6" onsubmit={send} novalidate>
				<div>
					<label class="field-label" for="message-recipient">Recipient</label>
					<select id="message-recipient" class="select" bind:value={recipientValue}>
						{#each recipients as recipient (recipient.value)}
							<option value={recipient.value}>{recipient.label}</option>
						{/each}
					</select>
				</div>

				<div class="mt-5">
					<div class="mb-2 flex items-center justify-between gap-3">
						<label class="field-label mb-0" for="message-body">Message</label>
						<span class="text-[11px] text-muted">NO EMAIL DELIVERY</span>
					</div>
					<textarea
						id="message-body"
						class="textarea min-h-[180px]"
						class:is-invalid={error}
						bind:value={body}
						placeholder="Write your update…"
						aria-invalid={Boolean(error)}></textarea>
					{#if error}
						<p class="field-error" role="alert">{error}</p>
					{/if}
				</div>

				<div class="mt-4">
					<p class="machine-label mb-2">starter.copy</p>
					<div class="flex flex-wrap gap-2">
						<button
							type="button"
							class="btn btn-secondary"
							onclick={() => applyTemplate('assignment')}
						>
							Team assignment
						</button>
						<button
							type="button"
							class="btn btn-secondary"
							onclick={() => applyTemplate('submission')}
						>
							Submission reminder
						</button>
						<button type="button" class="btn btn-secondary" onclick={() => applyTemplate('dates')}>
							Schedule update
						</button>
					</div>
				</div>

				<div
					class="mt-5 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
				>
					<p class="text-[12px] text-muted">
						To: <span class="text-ink">{selectedRecipient.label}</span>
					</p>
					<button type="submit" class="btn btn-primary">
						<Send size={13} aria-hidden="true" /> Record message
					</button>
				</div>
			</form>
		</div>

		<div class="space-y-5">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">message.outbox</span>
					<span class="text-[11px] text-muted">{buildWeek.messages.length} RECORDS</span>
				</div>
				{#if buildWeek.messages.length}
					<div class="max-h-[500px] overflow-y-auto">
						{#each buildWeek.messages as message (message.id)}
							<div class="border-b border-line px-4 py-4 last:border-b-0">
								<div class="flex items-start justify-between gap-3">
									<div class="flex items-center gap-2">
										<Check size={12} class="text-accent" aria-hidden="true" />
										<p class="text-[13px] text-ink">{message.recipient}</p>
									</div>
									<span class="shrink-0 text-[11px] text-muted">
										{formatSubmittedAt(message.sentAt)}
									</span>
								</div>
								<p class="mt-2 text-[12px] leading-relaxed text-muted">{message.body}</p>
								<p class="mt-2 text-[11px] tracking-[0.08em] text-secondary uppercase">
									prototype / not delivered
								</p>
							</div>
						{/each}
					</div>
				{:else}
					<div class="px-5 py-10 text-center text-[13px] text-muted">No messages recorded yet.</div>
				{/if}
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label">delivery.plan</span>
				</div>
				<div class="px-5 py-5">
					<div class="flex items-start gap-3">
						<Mail class="mt-0.5 shrink-0 text-accent" size={15} aria-hidden="true" />
						<p class="text-[12px] leading-relaxed text-muted">
							Backend integration will deliver these through the configured email provider, store
							delivery status, and support resend/revoke for access links.
						</p>
					</div>
					<div class="mt-4 flex items-start gap-3 border-t border-line pt-4">
						<Users class="mt-0.5 shrink-0 text-muted" size={15} aria-hidden="true" />
						<p class="text-[12px] leading-relaxed text-muted">
							Audience options are generated from the local registrant and team data.
						</p>
					</div>
				</div>
			</div>

			<a href={resolve('/admin/registrants')} class="text-action text-accent">
				Manage registrants <ArrowRight size={11} aria-hidden="true" />
			</a>
		</div>
	</div>
</section>
