<script lang="ts">
	import { ArrowLeft, ArrowRight, Check, FileCheck2, Plus, Save, Trash2 } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import BlinkingCursor from '#lib/components/ui/BlinkingCursor.svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import { DEMO_TEAM_MEMBER } from '#lib/mock/data.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import { PROJECT_CAPS } from '#lib/judging/rubric.js';
	import type { ProjectType, SubmissionDraft } from '#lib/types.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';
	import { isGitHubUrl, isValidHttpUrl } from '#lib/utils/validation.js';

	type RepositoryRow = { key: string; url: string };

	let sessionReady = $state(false);
	let sessionTeamId = $state('');
	let sessionRegistrantId = $state('');
	let sessionMemberName = $state('');
	let sessionEmail = $state('');

	const activeAccess = $derived(buildWeek.demoAccess);
	const team = $derived(
		sessionTeamId ? buildWeek.teams.find((entry) => entry.id === sessionTeamId) : undefined
	);
	const teamId = $derived(team?.id ?? '');
	const memberName = $derived(sessionMemberName || DEMO_TEAM_MEMBER);
	const contextChanged = $derived(
		Boolean(
			sessionReady &&
			sessionTeamId &&
			activeAccess &&
			(activeAccess.teamId !== sessionTeamId || activeAccess.email !== sessionEmail)
		)
	);
	const existing = $derived(
		teamId ? buildWeek.submissions.find((submission) => submission.teamId === teamId) : undefined
	);
	const isOpen = $derived(buildWeek.event.submissionsOpen);

	let projectName = $state('');
	let projectType = $state<ProjectType>('frontend-only');
	let appUrl = $state('');
	let backendUrl = $state('');
	let repositories = $state<RepositoryRow[]>([{ key: crypto.randomUUID(), url: '' }]);
	let about = $state('');
	let challenge = $state('');
	let videoUrl = $state('');
	let errors = $state<Record<string, string>>({});
	let confirmOpen = $state(false);
	let feedback = $state('');
	let feedbackTone = $state<'info' | 'danger'>('info');

	onMount(() => {
		const access = buildWeek.demoAccess;
		if (!access) {
			void goto(resolve('/(site)/access'), { replace: true });
			return;
		}

		// Pin the form to the identity that opened this page. A different tab can
		// request another demo link, but it must not change this submission target.
		sessionTeamId = access.teamId ?? '';
		sessionRegistrantId = access.registrantId ?? '';
		sessionMemberName = access.name;
		sessionEmail = access.email;
		sessionReady = true;

		if (sessionTeamId) loadDraft(sessionTeamId);
	});

	function loadDraft(expectedTeamId = sessionTeamId) {
		const draft = buildWeek.drafts.find((entry) => entry.teamId === expectedTeamId);
		if (!draft) return;
		projectType = draft.projectType ?? 'frontend-only';
		projectName = draft.projectName ?? '';
		appUrl = draft.appUrl;
		backendUrl = draft.backendUrl ?? '';
		repositories = draft.repositories.length
			? draft.repositories.map((url) => ({ key: crypto.randomUUID(), url }))
			: [{ key: crypto.randomUUID(), url: '' }];
		about = draft.about;
		challenge = draft.challenge;
		videoUrl = draft.videoUrl;
	}

	function addRepository() {
		repositories = [...repositories, { key: crypto.randomUUID(), url: '' }];
	}

	function removeRepository(key: string) {
		repositories = repositories.filter((repository) => repository.key !== key);
	}

	function draftValues(): Omit<SubmissionDraft, 'updatedAt'> {
		return {
			teamId,
			projectName,
			projectType,
			appUrl,
			backendUrl,
			repositories: repositories.map((repository) => repository.url.trim()).filter(Boolean),
			about,
			challenge,
			videoUrl
		};
	}

	function validate(): Record<string, string> {
		const nextErrors: Record<string, string> = {};
		if (!projectName.trim()) nextErrors.projectName = 'Give your project a name.';
		else if (projectName.trim().length > 80) {
			nextErrors.projectName = 'Keep the project name under 80 characters.';
		}
		if (!isValidHttpUrl(appUrl)) nextErrors.appUrl = 'Enter a working http(s) application URL.';
		if (projectType === 'full-stack' && !isValidHttpUrl(backendUrl)) {
			nextErrors.backendUrl = 'Enter a working http(s) backend URL for a full-stack project.';
		}

		const usableRepositories = repositories
			.map((repository) => repository.url.trim())
			.filter(Boolean);
		if (!usableRepositories.length) {
			nextErrors.repositories = 'Add at least one GitHub repository.';
		} else {
			const seen: string[] = [];
			repositories.forEach((repository, index) => {
				const url = repository.url.trim();
				if (url && !isGitHubUrl(url)) {
					nextErrors[`repository-${index}`] = 'Enter a GitHub repository URL.';
				}
				if (url && seen.includes(url)) {
					nextErrors[`repository-${index}`] = 'Each repository may only be listed once.';
				}
				seen.push(url);
			});
		}

		if (!about.trim()) nextErrors.about = 'Describe what you built.';
		if (!challenge.trim()) nextErrors.challenge = 'Describe a challenge and how you solved it.';
		if (!isValidHttpUrl(videoUrl)) {
			nextErrors.videoUrl = 'Enter a working http(s) video URL.';
		}
		return nextErrors;
	}

	async function prepareSubmission(event: SubmitEvent) {
		event.preventDefault();
		feedback = '';
		errors = validate();

		if (Object.keys(errors).length) {
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}

		confirmOpen = true;
	}

	function saveDraft() {
		feedbackTone = 'info';
		const result = buildWeek.saveDraft(draftValues());
		feedback = result.message ?? 'Draft saved.';
	}

	function submitFinal() {
		const expectedTeamId = teamId;
		if (!expectedTeamId) {
			feedbackTone = 'danger';
			feedback = 'The team context is no longer available.';
			confirmOpen = false;
			return;
		}

		const draftResult = buildWeek.saveDraft({ ...draftValues(), teamId: expectedTeamId });
		if (!draftResult.ok) {
			feedbackTone = 'danger';
			feedback = draftResult.message ?? 'The draft could not be saved.';
			confirmOpen = false;
			return;
		}

		const result = buildWeek.submitProject(expectedTeamId, memberName, sessionRegistrantId);
		confirmOpen = false;
		if (!result.ok) {
			feedbackTone = 'danger';
			feedback = result.message ?? 'The project could not be submitted.';
		}
	}
</script>

<svelte:head>
	<title>Project submission — Build Week</title>
</svelte:head>

<section class="shell py-8 sm:py-10 lg:py-12">
	<a href={resolve('/(site)/register')} class="text-action mb-7">
		<ArrowLeft size={12} aria-hidden="true" /> Back to build week
	</a>

	<div
		class="grid items-start gap-9 lg:grid-cols-[minmax(260px,0.62fr)_minmax(0,1.38fr)] lg:gap-14"
	>
		<aside class="lg:sticky lg:top-8">
			<p class="machine-label mb-3 flex items-center gap-2 text-accent">
				<span class="status-dot" aria-hidden="true"></span> HACK WEEK / PROJECT SUBMISSION
			</p>
			<h1 class="display-title text-ink">
				SHOW<br />YOUR<br />WORK<BlinkingCursor />
			</h1>
			<p class="mt-5 max-w-[390px] text-[15px] leading-[1.7] text-muted">
				Share what your team built, how it works, and what you learned along the way.
			</p>
			<p class="mt-4 text-[12px] text-secondary">// one final submission per team</p>

			<div class="mt-7 border border-line bg-surface">
				<div class="panel-header">
					<span class="machine-label">registered.team</span>
					<span class="font-mono text-[11px] text-muted">VERIFIED</span>
				</div>
				<div class="px-4 py-4">
					<p class="font-display text-[21px] font-semibold text-ink">
						{team?.name ?? 'Team pending'}
					</p>
					<p class="mt-1 text-[12px] text-muted">team_id: {team?.code ?? '—'}</p>
					<div class="mt-4 border-t border-line pt-3">
						<p class="machine-label mb-1">Submitting as</p>
						<p class="text-[14px] text-ink">{memberName}</p>
					</div>
				</div>
			</div>

			<div class="mt-4 border-l border-secondary/60 pl-3 text-[12px] leading-relaxed text-muted">
				Team is linked from your registration, not matched from free-text input. Access is
				represented by a private email link in this prototype.
			</div>
		</aside>

		<div class="min-w-0">
			{#if contextChanged}
				<div class="mb-4">
					<Notice tone="warning">
						Access changed in another tab. This form remains pinned to
						<span class="text-ink">{team?.name ?? 'the original team'}</span> for safety. Refresh after
						finishing if you intended to switch identities.
					</Notice>
				</div>
			{/if}

			{#if !sessionReady}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">submission.access</span>
						<span class="font-mono text-[12px] text-secondary">CHECKING CONTEXT</span>
					</div>
					<div class="px-5 py-10 text-[14px] text-muted">Restoring team access…</div>
				</div>
			{:else if !team}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">submission.access</span>
						<span class="font-mono text-[12px] text-secondary">NO TEAM ASSIGNMENT</span>
					</div>
					<div class="px-5 py-8 sm:px-7">
						<p class="machine-label mb-3 text-secondary">access.pending</p>
						<h2
							class="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-none font-semibold text-ink"
						>
							Your team isn’t assigned<BlinkingCursor />
						</h2>
						<p class="mt-4 text-[15px] leading-relaxed text-muted">
							The organiser must place this registered participant into a team before a project can
							be submitted.
						</p>
						<a href={resolve('/(site)/access')} class="btn btn-secondary mt-5">
							Request another access link
						</a>
					</div>
				</div>
			{:else if existing}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">project.submitted</span>
						<span class="font-mono text-[12px] text-secondary">FINAL / LOCKED</span>
					</div>
					<div class="px-5 py-7 sm:px-7 sm:py-8">
						<div
							class="mb-5 flex size-11 items-center justify-center border border-accent bg-selected text-accent"
						>
							<Check size={21} strokeWidth={2} aria-hidden="true" />
						</div>
						<p class="machine-label mb-2 text-accent">submission.complete</p>
						<h2
							class="font-display text-[clamp(2rem,5vw,2.8rem)] leading-none font-semibold text-ink uppercase"
						>
							Project submitted<BlinkingCursor />
						</h2>
						<p class="mt-4 max-w-[620px] text-[15px] leading-relaxed text-muted">
							{team?.name ?? 'Your team'}’s project was submitted on
							<span class="text-ink">{formatSubmittedAt(existing.submittedAt)}</span>. No further
							edits are allowed.
						</p>

						<div class="mt-6 border border-line bg-canvas px-4 py-3">
							<p class="machine-label mb-1">Project</p>
							<p class="text-[14px] text-ink">{existing.projectName}</p>
						</div>

						<div class="mt-6 grid gap-px border border-line bg-line sm:grid-cols-3">
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Submitted by</p>
								<p class="text-[14px] text-ink">{existing.submittedBy}</p>
							</div>
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Project type</p>
								<p class="text-[14px] text-ink">
									{existing.projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'}
								</p>
							</div>
							<div class="bg-canvas px-4 py-3">
								<p class="machine-label mb-1">Repositories</p>
								<p class="text-[14px] text-ink">{existing.repositories.length}</p>
							</div>
						</div>

						<div class="mt-6 space-y-4">
							<div>
								<p class="machine-label mb-1">Application</p>
								<a
									class="text-action break-all text-accent"
									href={existing.appUrl}
									target="_blank"
									rel="external noreferrer"
								>
									{existing.appUrl}
								</a>
							</div>
							{#if existing.backendUrl}
								<div>
									<p class="machine-label mb-1">Backend application</p>
									<a
										class="text-action break-all text-accent"
										href={existing.backendUrl}
										target="_blank"
										rel="external noreferrer"
									>
										{existing.backendUrl}
									</a>
								</div>
							{/if}
							<div>
								<p class="machine-label mb-1">Repositories</p>
								{#each existing.repositories as repository, index (repository + index)}
									<a
										class="text-action mb-1 block break-all text-accent"
										href={repository}
										target="_blank"
										rel="external noreferrer"
									>
										{repository}
									</a>
								{/each}
							</div>
							<div>
								<p class="machine-label mb-1">Video presentation</p>
								<a
									class="text-action break-all text-accent"
									href={existing.videoUrl}
									target="_blank"
									rel="external noreferrer"
								>
									{existing.videoUrl}
								</a>
							</div>
						</div>

						<div class="mt-6">
							<Notice tone="info">
								<span class="text-secondary">// commit capture pending backend</span> The final submission
								timestamp is saved. When the backend and GitHub integration are added, the latest commit
								on each repository’s default branch at or before this moment will be stored immutably
								for judging.
							</Notice>
						</div>

						<div class="mt-6 flex flex-col gap-2 sm:flex-row">
							<a href={resolve('/(site)/results')} class="btn btn-primary">
								{buildWeek.resultRelease ? 'View results and feedback' : 'View results status'}
							</a>
							<a href={resolve('/admin/teams/[id]', { id: teamId })} class="btn btn-secondary">
								View team in admin
							</a>
							<a href={resolve('/(site)/register')} class="btn btn-secondary">Return home</a>
						</div>
					</div>
				</div>
			{:else if !isOpen}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">submission.closed</span>
						<span class="font-mono text-[12px] text-secondary">PROJECTS LOCKED</span>
					</div>
					<div class="px-5 py-8 sm:px-7">
						<p class="machine-label mb-3 text-secondary">submission.status</p>
						<h2
							class="font-display text-[clamp(1.8rem,5vw,2.4rem)] leading-none font-semibold text-ink"
						>
							Submissions are closed<BlinkingCursor />
						</h2>
						<p class="mt-4 text-[15px] leading-relaxed text-muted">
							The organiser is no longer accepting project submissions. Reopen submissions from
							Event control to allow a team to submit.
						</p>
						<a href={resolve('/admin/event')} class="btn btn-secondary mt-5">Open event control</a>
					</div>
				</div>
			{:else}
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">project.submit</span>
						<span class="font-mono text-[12px] text-secondary">* REQUIRED</span>
					</div>

					<form class="px-5 py-6 sm:px-7 sm:py-7" onsubmit={prepareSubmission} novalidate>
						<div class="mb-6">
							<label class="field-label" for="project-name">Project or application name *</label>
							<input
								id="project-name"
								class="input"
								class:is-invalid={errors.projectName}
								bind:value={projectName}
								type="text"
								maxlength="80"
								placeholder="Issue Tracker"
								autocomplete="off"
								aria-invalid={Boolean(errors.projectName)}
							/>
							{#if errors.projectName}
								<p class="field-error" role="alert">{errors.projectName}</p>
							{:else}
								<p class="field-help">
									This appears on the judging page, results page, and certificate.
								</p>
							{/if}
						</div>

						<fieldset>
							<legend class="field-label">Project type *</legend>
							<div class="grid gap-3 sm:grid-cols-2">
								<label
									class="cursor-pointer border px-4 py-3 transition-colors {projectType ===
									'frontend-only'
										? 'border-accent bg-selected'
										: 'border-line hover:border-line-strong'}"
								>
									<input
										type="radio"
										name="project-type"
										value="frontend-only"
										bind:group={projectType}
										class="sr-only"
									/>
									<span class="flex items-center gap-2 text-sm font-semibold text-ink">
										<span class="text-accent">
											{projectType === 'frontend-only' ? '(●)' : '( )'}
										</span>
										Frontend only
									</span>
									<span class="mt-1 block pl-6 text-xs text-muted">
										Maximum score {PROJECT_CAPS['frontend-only']}
									</span>
								</label>
								<label
									class="cursor-pointer border px-4 py-3 transition-colors {projectType ===
									'full-stack'
										? 'border-accent bg-selected'
										: 'border-line hover:border-line-strong'}"
								>
									<input
										type="radio"
										name="project-type"
										value="full-stack"
										bind:group={projectType}
										class="sr-only"
									/>
									<span class="flex items-center gap-2 text-sm font-semibold text-ink">
										<span class="text-accent">{projectType === 'full-stack' ? '(●)' : '( )'}</span>
										Full-stack
									</span>
									<span class="mt-1 block pl-6 text-xs text-muted">
										Maximum score {PROJECT_CAPS['full-stack']}
									</span>
								</label>
							</div>
						</fieldset>

						<div class="mt-6">
							<label class="field-label" for="app-url">01 / Deployed application URL *</label>
							<input
								id="app-url"
								class="input"
								class:is-invalid={errors.appUrl}
								bind:value={appUrl}
								type="url"
								inputmode="url"
								placeholder="https://your-app.example.com"
								aria-invalid={Boolean(errors.appUrl)}
							/>
							{#if errors.appUrl}
								<p class="field-error" role="alert">{errors.appUrl}</p>
							{:else}
								<p class="field-help">Link to the working application your team built.</p>
							{/if}
						</div>

						{#if projectType === 'full-stack'}
							<div class="mt-6">
								<label class="field-label" for="backend-url">02 / Backend application URL *</label>
								<input
									id="backend-url"
									class="input"
									class:is-invalid={errors.backendUrl}
									bind:value={backendUrl}
									type="url"
									inputmode="url"
									placeholder="https://api.your-app.example.com"
									aria-invalid={Boolean(errors.backendUrl)}
								/>
								{#if errors.backendUrl}
									<p class="field-error" role="alert">{errors.backendUrl}</p>
								{:else}
									<p class="field-help">
										The deployed backend must be publicly accessible so judges can verify it.
									</p>
								{/if}
							</div>
						{/if}

						<div class="mt-6">
							<label class="field-label" for="repo-0">
								{projectType === 'full-stack' ? '03' : '02'} / GitHub repositories *
							</label>
							<div class="space-y-3">
								{#each repositories as repository, index (repository.key)}
									<div class="flex items-start gap-2">
										<div class="min-w-0 flex-1">
											<input
												id="repo-{index}"
												class="input"
												class:is-invalid={errors[`repository-${index}`] || errors.repositories}
												bind:value={repository.url}
												type="url"
												inputmode="url"
												placeholder="https://github.com/your-team/your-project"
												aria-label={index === 0
													? 'GitHub repository'
													: `GitHub repository ${index + 1}`}
												aria-invalid={Boolean(errors[`repository-${index}`])}
											/>
											{#if errors[`repository-${index}`]}
												<p class="field-error" role="alert">{errors[`repository-${index}`]}</p>
											{/if}
										</div>
										{#if repositories.length > 1}
											<button
												type="button"
												class="flex size-[46px] shrink-0 items-center justify-center border border-line text-muted transition-colors hover:border-danger hover:text-danger"
												onclick={() => removeRepository(repository.key)}
												aria-label={`Remove repository ${index + 1}`}
											>
												<Trash2 size={14} aria-hidden="true" />
											</button>
										{/if}
									</div>
								{/each}
							</div>
							{#if errors.repositories}
								<p class="field-error" role="alert">{errors.repositories}</p>
							{:else}
								<p class="field-help">Add each repository needed to review the project.</p>
							{/if}
							<button type="button" class="btn btn-secondary mt-3" onclick={addRepository}>
								<Plus size={13} aria-hidden="true" /> Add repository
							</button>
						</div>

						<div class="mt-6">
							<label class="field-label" for="about">
								{projectType === 'full-stack' ? '04' : '03'} / About the project *
							</label>
							<textarea
								id="about"
								class="textarea"
								class:is-invalid={errors.about}
								bind:value={about}
								placeholder="What did you build, who is it for, and how does it work?"
								aria-invalid={Boolean(errors.about)}></textarea>
							{#if errors.about}
								<p class="field-error" role="alert">{errors.about}</p>
							{:else}
								<p class="field-help">Describe the idea and the main features.</p>
							{/if}
						</div>

						<div class="mt-6">
							<label class="field-label" for="challenge">
								{projectType === 'full-stack' ? '05' : '04'} / A challenge &amp; how you solved it *
							</label>
							<textarea
								id="challenge"
								class="textarea"
								class:is-invalid={errors.challenge}
								bind:value={challenge}
								placeholder="Describe a challenge your team faced and the steps you took to solve it."
								aria-invalid={Boolean(errors.challenge)}></textarea>
							{#if errors.challenge}
								<p class="field-error" role="alert">{errors.challenge}</p>
							{:else}
								<p class="field-help">
									Tell the story: the problem, your approach, and the result.
								</p>
							{/if}
						</div>

						<div class="mt-6">
							<label class="field-label" for="video-url">
								{projectType === 'full-stack' ? '06' : '05'} / Video presentation URL *
							</label>
							<input
								id="video-url"
								class="input"
								class:is-invalid={errors.videoUrl}
								bind:value={videoUrl}
								type="url"
								inputmode="url"
								placeholder="https://youtube.com/watch?v=… or https://loom.com/share/…"
								aria-invalid={Boolean(errors.videoUrl)}
							/>
							{#if errors.videoUrl}
								<p class="field-error" role="alert">{errors.videoUrl}</p>
							{:else}
								<p class="field-help">
									Link to a video where your team presents the project. Make sure viewers can access
									it.
								</p>
							{/if}
						</div>

						<div class="mt-6">
							<Notice tone="warning">
								Before submitting: test your app, repository and video links. Make sure the
								organiser can open them.
							</Notice>
						</div>

						{#if feedback}
							<div class="mt-4">
								<Notice tone={feedbackTone}>
									{feedback}
								</Notice>
							</div>
						{/if}

						<div class="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
							<button type="button" class="btn btn-secondary sm:flex-1" onclick={saveDraft}>
								<Save size={14} aria-hidden="true" /> Save draft
							</button>
							<button type="submit" class="btn btn-primary sm:flex-[1.5]">
								Submit project for {team?.name ?? 'team'}
								<ArrowRight size={14} aria-hidden="true" />
							</button>
						</div>
						<p class="mt-3 text-right text-[11px] text-muted">
							Final submission is irreversible. Validation errors appear beside each field.
						</p>
					</form>
				</div>
			{/if}
		</div>
	</div>
</section>

<Modal open={confirmOpen} title="Confirm final submission" onclose={() => (confirmOpen = false)}>
	<div class="space-y-5">
		<div class="flex items-start gap-3">
			<FileCheck2
				class="mt-0.5 shrink-0 text-accent"
				size={19}
				strokeWidth={1.7}
				aria-hidden="true"
			/>
			<div>
				<p class="font-medium text-ink">Submit for {team?.name ?? 'this team'} as {memberName}?</p>
				<p class="mt-1">Once confirmed, this team cannot edit or replace its project submission.</p>
			</div>
		</div>

		<div class="border border-line bg-canvas px-4 py-3 text-[13px] leading-relaxed">
			<p class="mb-2 text-secondary">// judging snapshot</p>
			<p>
				We’ll judge the latest commit on each repository’s default branch at or before your
				confirmation time. Later changes won’t be included.
			</p>
			<p class="mt-2 text-muted">
				Commit resolution is not connected in this frontend prototype; the final implementation is
				part of the backend phase.
			</p>
		</div>

		<div class="border border-line bg-canvas px-4 py-3">
			<p class="machine-label mb-2">Submission snapshot</p>
			<p class="text-sm text-ink">
				{projectType === 'full-stack' ? 'Full-stack' : 'Frontend only'} · maximum
				{PROJECT_CAPS[projectType]} points
			</p>
			{#if projectType === 'full-stack' && backendUrl}
				<p class="mt-2 text-xs break-all text-muted">Backend: {backendUrl}</p>
			{/if}
			{#each repositories.filter( (repository) => repository.url.trim() ) as repository, index (repository.key)}
				<p class="mt-2 text-xs break-all text-muted">
					Repo {String(index + 1).padStart(2, '0')}: {repository.url}
				</p>
			{/each}
		</div>
	</div>

	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (confirmOpen = false)}>
			Keep editing
		</button>
		<button type="button" class="btn btn-primary" onclick={submitFinal}>
			<Check size={14} aria-hidden="true" /> Confirm final submission
		</button>
	{/snippet}
</Modal>
