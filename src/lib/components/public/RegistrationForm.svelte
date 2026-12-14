<script lang="ts">
	import { ArrowUpRight, Check, CornerDownRight } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { EntryType } from '#lib/types.js';

	let {
		compact = false,
		onregistered
	}: {
		compact?: boolean;
		onregistered?: () => void;
	} = $props();

	let mode = $state<EntryType>('solo');
	let name = $state('');
	let email = $state('');
	let teamName = $state('');
	let errors = $state<Record<string, string>>({});
	let formError = $state('');
	let success = $state(false);
	let registeredTeam = $state('');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		errors = {};
		formError = '';

		const result = buildWeek.registerIndividual({
			name,
			email,
			entryType: mode,
			teamName
		});

		if (!result.ok) {
			errors = result.errors ?? {};
			formError = errors.general ?? result.message ?? '';
			return;
		}

		registeredTeam =
			result.teamId !== undefined
				? (buildWeek.teams.find((team) => team.id === result.teamId)?.name ?? '')
				: '';
		success = true;
		name = '';
		email = '';
		teamName = '';
		onregistered?.();
	}

	function resetForm() {
		success = false;
		errors = {};
		formError = '';
	}
</script>

{#if success}
	<div class="px-5 py-6 sm:px-6 sm:py-7" aria-live="polite">
		<div
			class="mb-5 flex size-10 items-center justify-center border border-accent bg-selected text-accent"
		>
			<Check size={19} strokeWidth={2} aria-hidden="true" />
		</div>
		<p class="machine-label mb-2 text-accent">registration.received</p>
		<h2 class="font-display text-[28px] leading-none font-semibold text-ink uppercase">
			You’re registered<BlinkingCursor />
		</h2>
		<p class="mt-4 text-[15px] leading-relaxed text-muted">
			{#if mode === 'solo'}
				Solo entry received. The organiser will assemble your team and contact you by email.
			{:else}
				You’re linked to <span class="text-ink">{registeredTeam}</span>. Each teammate should
				register with the same team name so the organiser can keep the team together.
			{/if}
		</p>
		<div class="mt-5 border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
			<span class="text-secondary">// prototype</span> This registration is saved only in this browser.
			No email was sent.
		</div>
		<button type="button" class="btn btn-secondary mt-5" onclick={resetForm}>
			Register someone else <CornerDownRight size={14} aria-hidden="true" />
		</button>
	</div>
{:else}
	<form class:compact class="px-5 py-5 sm:px-6 sm:py-6" onsubmit={submit} novalidate>
		{#if formError}
			<div class="mb-5">
				<Notice tone="danger">{formError}</Notice>
			</div>
		{/if}
		<div class="mb-5 grid grid-cols-2 gap-2" role="group" aria-label="How are you joining?">
			<label
				class="cursor-pointer border px-3 py-3 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent {mode ===
				'solo'
					? 'border-accent bg-selected'
					: 'border-line bg-canvas hover:border-muted'}"
			>
				<input class="sr-only" type="radio" name="entry-type" value="solo" bind:group={mode} />
				<span class="flex items-center gap-2 text-[13px] font-medium text-ink">
					<span class:text-accent={mode === 'solo'} class="font-mono">
						{mode === 'solo' ? '(●)' : '( )'}
					</span>
					Match me
				</span>
				<span class="mt-1 block pl-6 text-[12px] leading-relaxed text-muted">
					The organiser will find you a team
				</span>
			</label>

			<label
				class="cursor-pointer border px-3 py-3 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent {mode ===
				'individual-team'
					? 'border-accent bg-selected'
					: 'border-line bg-canvas hover:border-muted'}"
			>
				<input
					class="sr-only"
					type="radio"
					name="entry-type"
					value="individual-team"
					bind:group={mode}
				/>
				<span class="flex items-center gap-2 text-[13px] font-medium text-ink">
					<span class:text-accent={mode === 'individual-team'} class="font-mono">
						{mode === 'individual-team' ? '(●)' : '( )'}
					</span>
					With a team
				</span>
				<span class="mt-1 block pl-6 text-[12px] leading-relaxed text-muted">
					We’re entering together
				</span>
			</label>
		</div>

		<div class="space-y-4">
			<div>
				<label class="field-label" for="registration-name">Name *</label>
				<input
					id="registration-name"
					class="input"
					class:is-invalid={errors.name}
					bind:value={name}
					type="text"
					placeholder="Your name"
					autocomplete="name"
					aria-invalid={Boolean(errors.name)}
					aria-describedby={errors.name ? 'registration-name-error' : undefined}
				/>
				{#if errors.name}
					<p id="registration-name-error" class="field-error" role="alert">{errors.name}</p>
				{/if}
			</div>

			<div>
				<label class="field-label" for="registration-email">Email *</label>
				<input
					id="registration-email"
					class="input"
					class:is-invalid={errors.email}
					bind:value={email}
					type="email"
					placeholder="you@example.com"
					autocomplete="email"
					aria-invalid={Boolean(errors.email)}
					aria-describedby={errors.email ? 'registration-email-error' : undefined}
				/>
				{#if errors.email}
					<p id="registration-email-error" class="field-error" role="alert">{errors.email}</p>
				{/if}
			</div>

			{#if mode === 'individual-team'}
				<div>
					<label class="field-label" for="registration-team">Team name *</label>
					<input
						id="registration-team"
						class="input"
						class:is-invalid={errors.teamName}
						bind:value={teamName}
						type="text"
						placeholder="Byte Me"
						autocomplete="organization"
						aria-invalid={Boolean(errors.teamName)}
						aria-describedby="registration-team-help{errors.teamName
							? ' registration-team-error'
							: ''}"
					/>
					{#if errors.teamName}
						<p id="registration-team-error" class="field-error" role="alert">{errors.teamName}</p>
					{:else}
						<p id="registration-team-help" class="field-help">
							Use the same team name as your teammates. Registering everyone at once?
							<a
								href={resolve('/(site)/register/team')}
								class="text-accent underline underline-offset-2"
							>
								Register a whole team
							</a>
						</p>
					{/if}
				</div>
			{:else}
				<div class="border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted">
					The organiser will match you with a team. Solo entries are not competition entries and
					cannot submit until a team is assigned.
				</div>
			{/if}
		</div>

		<button type="submit" class="btn btn-primary mt-5 w-full">
			Register <CornerDownRight size={14} strokeWidth={2} aria-hidden="true" />
		</button>

		<div class="mt-4 flex items-center justify-between gap-3 text-[12px] text-muted">
			<a class="text-action" href={resolve('/(site)/rules')}>Competition rules</a>
			<a class="text-action" href={resolve('/(site)/register/team')}>
				Register whole team <ArrowUpRight size={10} aria-hidden="true" />
			</a>
		</div>
	</form>
{/if}

<style>
	.compact {
		padding: 0;
	}
</style>
