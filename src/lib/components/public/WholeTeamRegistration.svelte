<script lang="ts">
	import { ArrowLeft, Check, LockKeyhole, Plus, Trash2, Users } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import PageMetadata from './PageMetadata.svelte';
	import type { Registration, TeamRegistrationReceipt } from '#lib/services/management.js';
	import type { TeamMemberInput } from '#lib/types.js';

	type MemberRow = TeamMemberInput & { key: string };
	let {
		registrationOpen,
		registerWholeTeam,
		showSubmissions = true,
		shareable = false
	}: {
		registrationOpen: boolean;
		registerWholeTeam: Registration['registerWholeTeam'];
		showSubmissions?: boolean;
		shareable?: boolean;
	} = $props();

	let teamName = $state('');
	let captainName = $state('');
	let captainEmail = $state('');
	let members = $state<MemberRow[]>([]);
	let errors = $state<Record<string, string>>({});
	let formError = $state('');
	let membersError = $state('');
	let successTeam = $state<TeamRegistrationReceipt | null>(null);
	const teamMembers = $derived(successTeam?.members ?? []);
	let saving = $state(false);

	function addMember() {
		if (1 + members.length >= 4) {
			membersError = 'Teams can have at most four members.';
			return;
		}
		membersError = '';
		members = [...members, { key: crypto.randomUUID(), name: '', email: '' }];
	}

	function removeMember(key: string) {
		membersError = '';
		members = members.filter((member) => member.key !== key);
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		errors = {};
		formError = '';

		saving = true;
		const result = await Promise.resolve(
			registerWholeTeam({
				teamName,
				captain: { name: captainName, email: captainEmail },
				members: members.map(({ name, email }) => ({ name, email }))
			})
		).finally(() => {
			saving = false;
		});

		if (!result.ok) {
			errors = result.errors ?? {};
			formError = errors.general ?? result.message ?? '';
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}

		successTeam = result;
	}
</script>

<PageMetadata
	title="Register a whole team — Build Week"
	description="Register a team of up to four people for Build Week, including the team captain."
	canonicalPath={shareable ? '/register/team' : undefined}
/>

<section class="shell py-10 sm:py-12 lg:py-16">
	<a href={resolve('/(site)')} class="text-action mb-8">
		<ArrowLeft size={12} aria-hidden="true" /> Back to build week
	</a>

	<div class="grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(480px,1.2fr)] lg:gap-16">
		<div class="lg:sticky lg:top-10">
			<p class="machine-label mb-4 flex items-center gap-2 text-accent">
				<Users size={14} strokeWidth={1.7} aria-hidden="true" /> team registration
			</p>
			<h1 class="display-title text-ink">
				BRING<br />THE<br /><span class="whitespace-nowrap">WHOLE TEAM<BlinkingCursor /></span>
			</h1>
			<p class="mt-6 max-w-[460px] text-[16px] leading-[1.7] text-muted">
				One captain can register everyone at once. Add each teammate below using the email they’ll
				use for event updates and project submission.
			</p>

			<div class="mt-8 space-y-3 border-t border-line pt-5 text-[14px] leading-relaxed text-muted">
				<p><span class="text-accent">01 /</span> One registration per email.</p>
				<p><span class="text-accent">02 /</span> The organiser can adjust membership later.</p>
				<p>
					<span class="text-accent">03 /</span> Teammates can still register separately with the same
					team name.
				</p>
			</div>
		</div>

		<div class="panel min-w-0">
			<div class="panel-header">
				<span class="machine-label text-accent">
					{successTeam ? 'team.registered' : 'team.new'}
				</span>
				<span class="font-mono text-[12px] text-secondary">
					{successTeam ? successTeam.teamCode : 'CAPTAIN + TEAMMATES'}
				</span>
			</div>

			{#if successTeam}
				<div class="px-5 py-7 sm:px-7 sm:py-8" aria-live="polite">
					<div
						class="mb-5 flex size-11 items-center justify-center border border-accent bg-selected text-accent"
					>
						<Check size={21} strokeWidth={2} aria-hidden="true" />
					</div>
					<p class="machine-label mb-2 text-accent">registration.received</p>
					<h2
						class="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-none font-semibold text-ink uppercase"
					>
						{successTeam.teamName}<span class="text-accent"><BlinkingCursor /></span>
					</h2>
					<p class="mt-4 text-[15px] leading-relaxed text-muted">
						{teamMembers.length}
						{teamMembers.length === 1 ? 'person is' : 'people are'} registered under this team. The organiser
						can adjust the roster from the admin dashboard.
					</p>

					<div class="mt-6 border border-line bg-canvas">
						{#each teamMembers as member, index (member.email)}
							<div
								class="flex items-center justify-between gap-4 border-b border-line px-4 py-3 last:border-b-0"
							>
								<div class="flex min-w-0 items-center gap-3">
									<span class="text-[12px] text-muted">{String(index + 1).padStart(2, '0')}</span>
									<div class="min-w-0">
										<p class="truncate text-[14px] text-ink">{member.name}</p>
										<p class="truncate text-[12px] text-muted">{member.email}</p>
									</div>
								</div>
								<span class="shrink-0 text-[11px] tracking-[0.08em] text-secondary uppercase">
									Registered
								</span>
							</div>
						{/each}
					</div>

					<div class="mt-5 flex flex-col gap-2 sm:flex-row">
						{#if showSubmissions}<a href={resolve('/(site)/access')} class="btn btn-primary flex-1">
								Request submission link
							</a>{/if}
						<a href={resolve('/(site)')} class="btn btn-secondary flex-1">Return home</a>
					</div>
				</div>
			{:else if !registrationOpen}
				<div class="px-5 py-8 sm:px-7 sm:py-9" aria-live="polite">
					<div
						class="mb-5 flex size-11 items-center justify-center border border-line bg-canvas text-muted"
					>
						<LockKeyhole size={20} strokeWidth={1.7} aria-hidden="true" />
					</div>
					<p class="machine-label mb-2 text-secondary">registration.closed</p>
					<h2
						class="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-none font-semibold text-ink uppercase"
					>
						Registration is closed<BlinkingCursor />
					</h2>
					<p class="mt-4 text-[15px] leading-relaxed text-muted">
						This event is no longer accepting new team entries. Existing registrations are
						unchanged.
						{#if showSubmissions}Registered team members can still request a submission link.{/if}
					</p>
					<div class="mt-6 flex flex-col gap-2 sm:flex-row">
						{#if showSubmissions}<a href={resolve('/(site)/access')} class="btn btn-primary flex-1">
								Request submission link
							</a>{/if}
						<a href={resolve('/(site)')} class="btn btn-secondary flex-1">Return home</a>
					</div>
				</div>
			{:else}
				<form class="px-5 py-6 sm:px-7 sm:py-7" onsubmit={submit} novalidate>
					{#if formError}
						<div class="mb-5">
							<Notice tone="danger">{formError}</Notice>
						</div>
					{/if}
					<div>
						<label class="field-label" for="team-name">Team name *</label>
						<input
							id="team-name"
							class="input"
							class:is-invalid={errors.teamName}
							bind:value={teamName}
							type="text"
							placeholder="Byte Me"
							autocomplete="organization"
							aria-invalid={Boolean(errors.teamName)}
						/>
						{#if errors.teamName}
							<p class="field-error" role="alert">{errors.teamName}</p>
						{:else}
							<p class="field-help">This becomes the team’s stable event identifier.</p>
						{/if}
					</div>

					<div class="mt-7 border-t border-line pt-6">
						<p class="machine-label mb-4 text-accent">01 / Team captain</p>
						<div class="grid gap-4 sm:grid-cols-2">
							<div>
								<label class="field-label" for="captain-name">Name *</label>
								<input
									id="captain-name"
									class="input"
									class:is-invalid={errors['captain.name']}
									bind:value={captainName}
									type="text"
									placeholder="Your name"
									autocomplete="name"
									aria-invalid={Boolean(errors['captain.name'])}
								/>
								{#if errors['captain.name']}
									<p class="field-error" role="alert">{errors['captain.name']}</p>
								{/if}
							</div>
							<div>
								<label class="field-label" for="captain-email">Email *</label>
								<input
									id="captain-email"
									class="input"
									class:is-invalid={errors['captain.email']}
									bind:value={captainEmail}
									type="email"
									placeholder="you@example.com"
									autocomplete="email"
									aria-invalid={Boolean(errors['captain.email'])}
								/>
								{#if errors['captain.email']}
									<p class="field-error" role="alert">{errors['captain.email']}</p>
								{/if}
							</div>
						</div>
					</div>

					<div class="mt-7 border-t border-line pt-6">
						<div class="mb-4 flex items-center justify-between gap-3">
							<p class="machine-label text-accent">02 / Teammates</p>
							<span class="text-[12px] text-muted">{members.length} added</span>
						</div>

						{#if members.length === 0}
							<div class="border border-dashed border-line px-4 py-5 text-center">
								<p class="text-[14px] text-muted">
									Add teammates, or register just yourself for now.
								</p>
							</div>
						{:else}
							<div class="space-y-4">
								{#each members as member, index (member.key)}
									<div class="border border-line bg-canvas p-4">
										<div class="mb-3 flex items-center justify-between gap-3">
											<span class="text-[11px] tracking-[0.1em] text-secondary uppercase">
												TEAMMATE {String(index + 1).padStart(2, '0')}
											</span>
											<button
												type="button"
												class="inline-flex items-center gap-1 text-[12px] text-muted hover:text-danger"
												onclick={() => removeMember(member.key)}
											>
												<Trash2 size={11} aria-hidden="true" /> Remove
											</button>
										</div>
										<div class="grid gap-4 sm:grid-cols-2">
											<div>
												<label class="field-label" for="member-name-{member.key}">Name *</label>
												<input
													id="member-name-{member.key}"
													class="input"
													class:is-invalid={errors[`member-${index}.name`]}
													bind:value={member.name}
													type="text"
													placeholder="Teammate name"
													autocomplete="name"
													aria-invalid={Boolean(errors[`member-${index}.name`])}
												/>
												{#if errors[`member-${index}.name`]}
													<p class="field-error" role="alert">{errors[`member-${index}.name`]}</p>
												{/if}
											</div>
											<div>
												<label class="field-label" for="member-email-{member.key}">Email *</label>
												<input
													id="member-email-{member.key}"
													class="input"
													class:is-invalid={errors[`member-${index}.email`]}
													bind:value={member.email}
													type="email"
													placeholder="teammate@example.com"
													autocomplete="email"
													aria-invalid={Boolean(errors[`member-${index}.email`])}
												/>
												{#if errors[`member-${index}.email`]}
													<p class="field-error" role="alert">{errors[`member-${index}.email`]}</p>
												{/if}
											</div>
										</div>
									</div>
								{/each}
							</div>
						{/if}

						<button type="button" class="btn btn-secondary mt-4" onclick={addMember}>
							<Plus size={14} aria-hidden="true" /> Add teammate
						</button>
						{#if membersError}
							<p class="field-error" role="alert">{membersError}</p>
						{:else}
							<p class="field-help">
								Add teammates now or register them later with the same team name. Teams need at
								least two members to submit.
							</p>
						{/if}
					</div>

					<div class="mt-7 border-t border-line pt-5">
						<Notice tone="info">
							Every teammate will be linked to <span class="text-ink">
								{teamName || 'this team'}
							</span>. Check each teammate’s email address before registering.
						</Notice>
						<button type="submit" class="btn btn-primary mt-4 w-full" disabled={saving}>
							Register whole team
						</button>
					</div>
				</form>
			{/if}
		</div>
	</div>
</section>
