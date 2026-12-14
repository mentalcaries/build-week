<script lang="ts">
	import {
		ArrowRight,
		Check,
		ChevronDown,
		Mail,
		PenLine,
		Plus,
		Send,
		Sparkles,
		Users
	} from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { MERGE_VARIABLES, renderTemplate } from '#lib/email/template.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { EmailCategory } from '#lib/types.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';

	type Tab = 'send' | 'templates' | 'history';
	type AudienceKind = 'all' | 'registrant' | 'team';

	const categories: { value: EmailCategory; label: string }[] = [
		{ value: 'registration', label: 'Registration' },
		{ value: 'team', label: 'Team' },
		{ value: 'submission', label: 'Submission' },
		{ value: 'event', label: 'Event' },
		{ value: 'results', label: 'Results' },
		{ value: 'custom', label: 'Custom' }
	];

	let activeTab = $state<Tab>('send');
	let selectedTemplateId = $state('template-kickoff-rules');
	let audienceKind = $state<AudienceKind>('all');
	let audienceId = $state('');
	let feedback = $state('');
	let feedbackTone = $state<'success' | 'danger' | 'warning'>('success');
	let sendConfirm = $state(false);

	let editorId = $state<string | undefined>(undefined);
	let editorName = $state('');
	let editorCategory = $state<EmailCategory>('event');
	let editorSubject = $state('');
	let editorBody = $state('');
	let editorErrors = $state<Record<string, string>>({});
	let editorLoaded = $state(false);

	onMount(() => {
		loadTemplate(selectedTemplateId);
		const to = page.url.searchParams.get('to');
		if (to) {
			const registrant = buildWeek.registrants.find(
				(entry) => entry.email.toLowerCase() === to.toLowerCase()
			);
			if (registrant) {
				audienceKind = 'registrant';
				audienceId = registrant.id;
				selectedTemplateId = 'template-team-assignment';
			}
		}
	});

	const selectedTemplate = $derived(
		buildWeek.emailTemplates.find((template) => template.id === selectedTemplateId) ?? null
	);
	const audienceRegistrant = $derived(
		audienceKind === 'registrant'
			? buildWeek.registrants.find((entry) => entry.id === audienceId)
			: undefined
	);
	const audienceTeam = $derived(
		audienceKind === 'team' ? buildWeek.teams.find((entry) => entry.id === audienceId) : undefined
	);
	const audienceCount = $derived.by(() => {
		if (audienceKind === 'all') return buildWeek.registrants.length;
		if (audienceKind === 'team') {
			return buildWeek.registrants.filter((entry) => entry.teamId === audienceId).length;
		}
		return audienceRegistrant ? 1 : 0;
	});
	const audienceLabel = $derived.by(() => {
		if (audienceKind === 'all') return 'All registered participants';
		if (audienceKind === 'team') return audienceTeam?.name ?? 'No team selected';
		return audienceRegistrant?.name ?? 'No participant selected';
	});
	const previewRecipient = $derived(
		audienceRegistrant ??
			buildWeek.registrants.find((entry) => entry.teamId === audienceId) ??
			buildWeek.registrants[0]
	);
	const preview = $derived.by(() => {
		if (!selectedTemplate || !previewRecipient) return { subject: '', body: '' };
		const team = buildWeek.teams.find((entry) => entry.id === previewRecipient.teamId);
		const submission = buildWeek.submissions.find(
			(entry) => entry.teamId === previewRecipient.teamId
		);
		const resultLink = buildWeek.resultAccessLinks.find(
			(entry) => entry.teamId === previewRecipient.teamId && !entry.revokedAt
		);
		const origin = window.location.origin;
		const values = {
			'participant.name': previewRecipient.name,
			'participant.first_name': previewRecipient.name.split(' ')[0],
			'team.name': team?.name ?? 'your team',
			'submission.project_name': submission?.projectName ?? 'your project',
			'event.name': buildWeek.event.name,
			'event.rules_url': `${origin}/rules/v/${buildWeek.event.rulesVersion}`,
			'submission.link': `${origin}/access`,
			'submission.url': `${origin}/submit`,
			'results.url': resultLink ? `${origin}/results/${resultLink.token}` : `${origin}/results`
		};
		return {
			subject: renderTemplate(selectedTemplate.subject, values),
			body: renderTemplate(selectedTemplate.body, values)
		};
	});
	const kickoffRecorded = $derived(buildWeek.emailSends.some((send) => send.trigger === 'kickoff'));
	const kickoffAvailable = $derived(buildWeek.event.lifecycle === 'progress' && !kickoffRecorded);

	function report(result: { ok: boolean; message?: string }) {
		feedbackTone = result.ok ? 'success' : 'danger';
		feedback = result.message ?? (result.ok ? 'Done.' : 'The action failed.');
	}

	function loadTemplate(templateId: string) {
		const template = buildWeek.emailTemplates.find((entry) => entry.id === templateId);
		if (!template) return;
		editorId = template.id;
		editorName = template.name;
		editorCategory = template.category;
		editorSubject = template.subject;
		editorBody = template.body;
		editorErrors = {};
		editorLoaded = true;
		selectedTemplateId = template.id;
	}

	function newTemplate() {
		editorId = undefined;
		editorName = 'New email template';
		editorCategory = 'custom';
		editorSubject = '';
		editorBody = '';
		editorErrors = {};
		editorLoaded = true;
		activeTab = 'templates';
	}

	async function saveTemplate(event: SubmitEvent) {
		event.preventDefault();
		const result = buildWeek.saveEmailTemplate({
			id: editorId,
			name: editorName,
			category: editorCategory,
			subject: editorSubject,
			body: editorBody
		});
		if (!result.ok) {
			editorErrors = result.errors ?? {};
			feedback = '';
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		const match = buildWeek.emailTemplates.find(
			(template) => template.name === editorName && template.subject === editorSubject
		);
		if (match) {
			selectedTemplateId = match.id;
			editorId = match.id;
		}
		report(result);
	}

	function insertVariable(variable: string) {
		editorBody = `${editorBody}{{${variable}}}`;
	}

	function sendEmail() {
		if (!selectedTemplate) return;
		const result = buildWeek.recordEmailSend({
			templateId: selectedTemplate.id,
			audience: {
				kind: audienceKind,
				id: audienceKind === 'all' ? undefined : audienceId
			}
		});
		sendConfirm = false;
		report(result);
		if (result.ok) activeTab = 'history';
	}

	function sendKickoff() {
		const result = buildWeek.sendKickoffEmail();
		report(result);
		if (result.ok) activeTab = 'history';
	}
</script>

<svelte:head>
	<title>Email — Build Week admin</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="machine-label mb-2">organiser.console / email</p>
			<h1 class="page-title text-ink">
				email.console<span class="text-accent"><BlinkingCursor /></span>
			</h1>
			<p class="mt-3 max-w-[700px] leading-relaxed text-muted">
				Create reusable participant emails, preview merge fields, and record sends. Real delivery
				will be handled by the Go API.
			</p>
		</div>
		<button type="button" class="btn btn-primary" onclick={newTemplate}>
			<Plus size={14} aria-hidden="true" /> New template
		</button>
	</div>

	{#if feedback}
		<div class="mb-5" aria-live="polite"><Notice tone={feedbackTone}>{feedback}</Notice></div>
	{/if}

	<div class="no-scrollbar mb-5 flex overflow-x-auto border border-line bg-surface" role="tablist">
		{#each [['send', 'Send email'], ['templates', 'Templates'], ['history', 'History']] as [value, label] (value)}
			<button
				type="button"
				role="tab"
				aria-selected={activeTab === value}
				class="min-h-11 shrink-0 border-r border-line px-4 text-sm font-medium last:border-r-0 {activeTab ===
				value
					? 'bg-selected text-accent'
					: 'text-muted hover:bg-bar hover:text-ink'}"
				onclick={() => (activeTab = value as Tab)}
			>
				{label}
			</button>
		{/each}
	</div>

	{#if activeTab === 'send'}
		<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
			<div class="space-y-5">
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">compose.email</span>
						<span class="font-mono text-[11px] text-muted">PROTOTYPE / NO DELIVERY</span>
					</div>
					<form
						class="px-5 py-5"
						onsubmit={(event) => {
							event.preventDefault();
							sendConfirm = true;
						}}
					>
						<label class="field-label" for="email-template">Template</label>
						<select
							id="email-template"
							class="select"
							bind:value={selectedTemplateId}
							onchange={() => loadTemplate(selectedTemplateId)}
						>
							{#each buildWeek.emailTemplates as template (template.id)}
								<option value={template.id}>{template.name}</option>
							{/each}
						</select>

						<fieldset class="mt-5">
							<legend class="field-label">Audience</legend>
							<div class="space-y-2">
								<label class="flex items-center gap-3 border border-line px-3 py-3">
									<input type="radio" name="audience" value="all" bind:group={audienceKind} />
									<span class="text-sm text-ink">All registered participants</span>
								</label>
								<label class="flex items-center gap-3 border border-line px-3 py-3">
									<input type="radio" name="audience" value="team" bind:group={audienceKind} />
									<span class="text-sm text-ink">A specific team</span>
								</label>
								<label class="flex items-center gap-3 border border-line px-3 py-3">
									<input
										type="radio"
										name="audience"
										value="registrant"
										bind:group={audienceKind}
									/>
									<span class="text-sm text-ink">One participant</span>
								</label>
							</div>
						</fieldset>

						{#if audienceKind === 'team'}
							<div class="mt-4">
								<label class="field-label" for="audience-team">Team</label>
								<select id="audience-team" class="select" bind:value={audienceId}>
									<option value="">Select a team…</option>
									{#each buildWeek.teams as team (team.id)}
										<option value={team.id}>{team.name}</option>
									{/each}
								</select>
							</div>
						{:else if audienceKind === 'registrant'}
							<div class="mt-4">
								<label class="field-label" for="audience-person">Participant</label>
								<select id="audience-person" class="select" bind:value={audienceId}>
									<option value="">Select a participant…</option>
									{#each buildWeek.registrants as registrant (registrant.id)}
										<option value={registrant.id}>{registrant.name} — {registrant.email}</option>
									{/each}
								</select>
							</div>
						{/if}

						<div class="mt-5 border border-line bg-canvas px-4 py-3">
							<p class="text-sm text-ink">{audienceCount} recipients</p>
							<p class="mt-1 text-xs text-muted">
								{audienceLabel} · status will be recorded as “not delivered”
							</p>
						</div>

						<button
							type="submit"
							class="btn btn-primary mt-5 w-full"
							disabled={!selectedTemplate ||
								audienceCount === 0 ||
								(audienceKind !== 'all' && !audienceId)}
						>
							<Send size={14} aria-hidden="true" /> Review and record
						</button>
					</form>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">event.trigger</span>
						<span class="font-mono text-[11px] text-muted">KICKOFF</span>
					</div>
					<div class="px-5 py-5">
						<p class="text-sm leading-relaxed text-muted">
							Record the rules email for every registered participant when the event moves into
							progress. It can only run once per event.
						</p>
						{#if kickoffRecorded}
							<Notice tone="success" title="Kickoff email recorded">
								The rules email already exists in the prototype send history.
							</Notice>
						{:else if !kickoffAvailable}
							<Notice tone="warning">
								Move the event into progress before running the kickoff trigger.
							</Notice>
						{:else}
							<button type="button" class="btn btn-secondary mt-4 w-full" onclick={sendKickoff}>
								<Sparkles size={14} aria-hidden="true" /> Record kickoff email
							</button>
						{/if}
					</div>
				</div>
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">preview</span>
					<span class="text-xs text-muted">First recipient / merge fields resolved</span>
				</div>
				<div class="px-5 py-5">
					<div class="border border-line bg-canvas px-4 py-4">
						<p class="text-xs text-muted">Subject</p>
						<p class="mt-1 font-semibold text-ink">{preview.subject || 'No template selected'}</p>
						<hr class="my-4 border-line" />
						<pre class="text-sm leading-relaxed whitespace-pre-wrap text-muted">{preview.body}</pre>
					</div>
					<p class="mt-3 text-xs text-muted">
						Prototype only: this records recipients and content. The Go API will deliver email.
					</p>
				</div>
			</div>
		</div>
	{:else if activeTab === 'templates'}
		<div class="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">templates</span>
					<span class="text-xs text-muted">{buildWeek.emailTemplates.length}</span>
				</div>
				<div class="max-h-[620px] overflow-y-auto">
					{#each buildWeek.emailTemplates as template (template.id)}
						<button
							type="button"
							class="flex w-full items-start justify-between gap-3 border-b border-line px-4 py-3 text-left last:border-b-0 {selectedTemplateId ===
							template.id
								? 'bg-selected'
								: 'hover:bg-bar'}"
							onclick={() => {
								selectedTemplateId = template.id;
								loadTemplate(template.id);
							}}
						>
							<span>
								<span class="block text-sm font-medium text-ink">{template.name}</span>
								<span class="mt-1 block text-xs text-muted">{template.category}</span>
							</span>
							<PenLine size={13} class="mt-1 shrink-0 text-muted" aria-hidden="true" />
						</button>
					{/each}
				</div>
			</div>

			{#if editorLoaded}
				<form class="panel" onsubmit={saveTemplate} novalidate>
					<div class="panel-header">
						<span class="machine-label text-accent">template.editor</span>
						<span class="font-mono text-[11px] text-muted">
							{editorId ? 'EDIT' : 'NEW'}
						</span>
					</div>
					<div class="px-5 py-5">
						<div class="grid gap-4 sm:grid-cols-2">
							<div>
								<label class="field-label" for="editor-name">Template name *</label>
								<input
									id="editor-name"
									class="input"
									class:is-invalid={editorErrors.name}
									bind:value={editorName}
									type="text"
									aria-invalid={Boolean(editorErrors.name)}
								/>
								{#if editorErrors.name}<p class="field-error">{editorErrors.name}</p>{/if}
							</div>
							<div>
								<label class="field-label" for="editor-category">Category</label>
								<select id="editor-category" class="select" bind:value={editorCategory}>
									{#each categories as category (category.value)}
										<option value={category.value}>{category.label}</option>
									{/each}
								</select>
							</div>
						</div>

						<div class="mt-5">
							<label class="field-label" for="editor-subject">Subject *</label>
							<input
								id="editor-subject"
								class="input"
								class:is-invalid={editorErrors.subject}
								bind:value={editorSubject}
								type="text"
								aria-invalid={Boolean(editorErrors.subject)}
							/>
							{#if editorErrors.subject}<p class="field-error">{editorErrors.subject}</p>{/if}
						</div>

						<div class="mt-5">
							<label class="field-label" for="editor-body">Email body *</label>
							<textarea
								id="editor-body"
								class="textarea min-h-[280px]"
								class:is-invalid={editorErrors.body}
								bind:value={editorBody}
								aria-invalid={Boolean(editorErrors.body)}></textarea>
							{#if editorErrors.body}<p class="field-error">{editorErrors.body}</p>{/if}
						</div>

						<div class="mt-4">
							<p class="field-label">Insert merge field</p>
							<div class="flex flex-wrap gap-2">
								{#each MERGE_VARIABLES as variable (variable)}
									<button
										type="button"
										class="border border-line px-2 py-1 font-mono text-[11px] text-muted hover:border-accent hover:text-accent"
										onclick={() => insertVariable(variable)}
									>
										{variable}
									</button>
								{/each}
							</div>
						</div>

						<div
							class="mt-5 flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between"
						>
							<button type="button" class="btn btn-secondary" onclick={newTemplate}>
								Create another
							</button>
							<button type="submit" class="btn btn-primary">
								<Check size={14} aria-hidden="true" /> Save template
							</button>
						</div>
					</div>
				</form>
			{/if}
		</div>
	{:else}
		<div class="space-y-5">
			<div class="panel">
				<div class="panel-header">
					<span class="machine-label text-accent">send.history</span>
					<span class="text-xs text-muted">{buildWeek.emailSends.length} RECORDED</span>
				</div>
				{#if buildWeek.emailSends.length}
					<div>
						{#each buildWeek.emailSends as send (send.id)}
							<details class="border-b border-line last:border-b-0">
								<summary
									class="flex cursor-pointer flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
								>
									<div>
										<p class="text-sm font-medium text-ink">{send.subject}</p>
										<p class="mt-1 text-xs text-muted">
											{send.templateName} · {send.audienceLabel} · {send.recipients.length}
											recipients
										</p>
									</div>
									<div
										class="flex shrink-0 items-center justify-between gap-3 text-left sm:justify-end sm:text-right"
									>
										<div>
											<p class="font-mono text-[11px] text-warning">RECORDED / NOT DELIVERED</p>
											<p class="mt-1 text-xs text-muted">{formatSubmittedAt(send.createdAt)}</p>
										</div>
										<span class="inline-flex items-center gap-1 text-xs text-muted">
											View <ChevronDown size={13} aria-hidden="true" />
										</span>
									</div>
								</summary>
								<div class="border-t border-line bg-canvas px-4 py-4">
									<p class="mb-3 text-xs text-muted">
										Example merge for {send.deliveries[0]?.name ?? 'the first recipient'}. Each
										recipient receives their own resolved values.
									</p>
									<pre
										class="text-sm leading-relaxed whitespace-pre-wrap text-muted">{send.body}</pre>
									<p class="mt-4 font-mono text-[11px] break-all text-muted">
										Recipients: {send.recipients.join(', ')}
									</p>
									<details class="mt-4 border-t border-line pt-3">
										<summary class="cursor-pointer text-xs text-accent">
											View per-recipient merge previews ({send.deliveries.length})
										</summary>
										<div class="mt-3 space-y-3">
											{#each send.deliveries as delivery (delivery.email)}
												<div class="border border-line bg-surface px-3 py-3">
													<p class="font-mono text-[11px] text-muted">{delivery.email}</p>
													<p class="mt-2 text-xs font-semibold text-ink">{delivery.subject}</p>
													<pre
														class="mt-2 text-xs leading-relaxed whitespace-pre-wrap text-muted">{delivery.body}</pre>
												</div>
											{/each}
										</div>
									</details>
								</div>
							</details>
						{/each}
					</div>
				{:else}
					<div class="px-5 py-10 text-center text-sm text-muted">
						No emails have been recorded yet.
					</div>
				{/if}
			</div>

			<div class="panel">
				<div class="panel-header">
					<span class="machine-label">merge.fields</span>
				</div>
				<div class="px-5 py-5">
					<p class="text-sm leading-relaxed text-muted">
						Templates support participant, team, event, submission and results variables. Access
						links are never sent to bulk audiences.
					</p>
					<div class="mt-3 flex flex-wrap gap-2">
						{#each MERGE_VARIABLES as variable (variable)}
							<span class="border border-line px-2 py-1 font-mono text-[11px] text-muted">
								{variable}
							</span>
						{/each}
					</div>
					<a href={resolve('/(site)/rules')} class="text-action mt-4">
						View public rules <ArrowRight size={11} aria-hidden="true" />
					</a>
				</div>
			</div>
		</div>
	{/if}

	<div class="mt-5 flex flex-wrap items-center gap-4 border-t border-line pt-4 text-xs text-muted">
		<span class="inline-flex items-center gap-2">
			<Mail size={13} aria-hidden="true" /> Templates support merge fields
		</span>
		<span class="inline-flex items-center gap-2">
			<Users size={13} aria-hidden="true" /> Audience is snapshotted in the prototype
		</span>
		<a href={resolve('/admin/registrants')} class="text-action text-accent">Manage registrants</a>
	</div>
</section>

<Modal open={sendConfirm} title="Record this email?" onclose={() => (sendConfirm = false)}>
	<div class="space-y-4">
		<p>
			Record <span class="text-ink">{selectedTemplate?.name}</span> for
			<span class="text-ink">{audienceLabel}</span> ({audienceCount}
			{audienceCount === 1 ? 'recipient' : 'recipients'}).
		</p>
		<Notice tone="warning">
			This is a prototype action. No email will be delivered. The send will appear in history as
			“Recorded — not delivered.”
		</Notice>
	</div>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (sendConfirm = false)}>
			Cancel
		</button>
		<button type="button" class="btn btn-primary" onclick={sendEmail}> Record send </button>
	{/snippet}
</Modal>
