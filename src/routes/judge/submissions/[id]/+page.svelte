<script lang="ts">
	import { ArrowLeft, Check, ExternalLink, LockKeyhole, ShieldCheck } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import Modal from '#lib/components/ui/Modal.svelte';
	import Notice from '#lib/components/ui/Notice.svelte';
	import {
		emptyScores,
		PROJECT_CAPS,
		RUBRIC,
		SLOP_MAX,
		scoreBreakdown,
		validateScores
	} from '#lib/judging/rubric.js';
	import { buildWeek } from '#lib/services/mock-build-week.svelte.js';
	import type { CriteriaScores, ReviewCriterionKey, ReviewFeedback } from '#lib/types.js';
	import { formatSubmittedAt } from '#lib/utils/format.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const judge = $derived(
		buildWeek.judges.find((entry) => entry.id === buildWeek.judgeSession?.judgeId) ?? null
	);
	const submission = $derived(buildWeek.submissions.find((entry) => entry.id === params.id));
	const team = $derived(
		submission ? buildWeek.teams.find((entry) => entry.id === submission.teamId) : undefined
	);
	const existing = $derived(
		buildWeek.reviews.find(
			(review) => review.submissionId === params.id && review.judgeId === judge?.id
		)
	);
	const submitted = $derived(existing?.status === 'submitted');

	function blankScoreInputs(): Record<ReviewCriterionKey, string> {
		return RUBRIC.reduce(
			(inputs, criterion) => {
				inputs[criterion.key] = '';
				return inputs;
			},
			{} as Record<ReviewCriterionKey, string>
		);
	}

	function inputNumber(value: string): number {
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : 0;
	}

	let scoreInputs = $state<Record<ReviewCriterionKey, string>>(blankScoreInputs());
	let slopInput = $state('');
	let badInput = $state<Record<string, boolean>>({});
	let feedback = $state<ReviewFeedback>({ strengths: '', improvements: '', overall: '' });
	let errors = $state<Record<string, string>>({});
	let feedbackMessage = $state('');
	let feedbackSuccess = $state(true);
	let confirmOpen = $state(false);
	let finalConfirmed = $state(false);

	onMount(() => {
		if (existing) {
			scoreInputs = Object.fromEntries(
				RUBRIC.map((criterion) => [
					criterion.key,
					criterion.key === 'backendDeployment' && submission?.projectType === 'frontend-only'
						? ''
						: String(existing.scores[criterion.key])
				])
			) as Record<ReviewCriterionKey, string>;
			slopInput = Math.abs(existing.slopPenalty) ? String(Math.abs(existing.slopPenalty)) : '';
			feedback = { ...existing.feedback };
		}
	});

	const projectType = $derived(submission?.projectType ?? 'frontend-only');
	const scores = $derived.by<CriteriaScores>(() => {
		const next = emptyScores();
		for (const criterion of RUBRIC) {
			next[criterion.key] =
				criterion.key === 'backendDeployment' && projectType === 'frontend-only'
					? 0
					: inputNumber(scoreInputs[criterion.key]);
		}
		return next;
	});
	const slopDeduction = $derived(inputNumber(slopInput));
	const liveErrors = $derived(validateScores(scores, -slopDeduction, projectType));
	const badInputErrors = $derived.by(() => {
		const next: Record<string, string> = {};
		for (const criterion of RUBRIC) {
			if (badInput[criterion.key]) {
				next[criterion.key] = `Enter a whole number from 0 to ${criterion.max}.`;
			}
		}
		if (badInput.slopPenalty) {
			next.slopPenalty = `Enter a deduction from 0 to ${SLOP_MAX}.`;
		}
		return next;
	});
	const hasBadInput = $derived(Object.values(badInput).some(Boolean));
	const scoresIncomplete = $derived(
		RUBRIC.some(
			(criterion) =>
				!(criterion.key === 'backendDeployment' && projectType === 'frontend-only') &&
				scoreInputs[criterion.key].trim() === ''
		)
	);
	const provisional = $derived(
		scoresIncomplete || Object.keys(liveErrors).length > 0 || hasBadInput
	);
	const fieldErrors = $derived({ ...errors, ...liveErrors, ...badInputErrors });
	const breakdown = $derived(scoreBreakdown(scores, -Math.abs(slopDeduction), projectType));

	function clearError(key: string) {
		if (!errors[key]) return;
		const next = { ...errors };
		delete next[key];
		errors = next;
	}

	function updateScore(key: ReviewCriterionKey, input: HTMLInputElement) {
		scoreInputs = { ...scoreInputs, [key]: input.value };
		badInput = { ...badInput, [key]: input.validity.badInput };
		if (input.value.trim() !== '') clearError(key);
	}

	function updateSlop(input: HTMLInputElement) {
		slopInput = input.value;
		badInput = { ...badInput, slopPenalty: input.validity.badInput };
		clearError('slopPenalty');
	}

	function clearFeedbackError(key: 'strengths' | 'improvements', value: string) {
		if (value.trim()) clearError(key);
	}

	async function prepareFinal(event: SubmitEvent) {
		event.preventDefault();
		if (!submission) return;

		const nextErrors: Record<string, string> = {};
		for (const criterion of RUBRIC) {
			if (criterion.key === 'backendDeployment' && submission.projectType === 'frontend-only') {
				continue;
			}
			if (scoreInputs[criterion.key].trim() === '') {
				nextErrors[criterion.key] = `Enter a score from 0 to ${criterion.max}.`;
			}
		}
		if (!feedback.strengths.trim()) nextErrors.strengths = 'Share at least one strength.';
		if (!feedback.improvements.trim()) nextErrors.improvements = 'Share at least one improvement.';
		errors = nextErrors;

		if (Object.keys(liveErrors).length || Object.keys(nextErrors).length || hasBadInput) {
			await tick();
			document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}

		finalConfirmed = false;
		confirmOpen = true;
	}

	function submitFinal() {
		if (!judge || !submission) return;
		const result = buildWeek.saveReview(
			judge.id,
			submission.id,
			{ scores, slopPenalty: -Math.abs(slopDeduction), feedback },
			true
		);
		if (!result.ok) {
			errors = result.errors ?? {};
			feedbackSuccess = false;
			feedbackMessage = result.message ?? 'The review could not be submitted.';
			confirmOpen = false;
			return;
		}
		void goto(resolve('/judge'));
	}
</script>

<svelte:head>
	<title>{team?.name ?? 'Project'} review — Build Week judging</title>
</svelte:head>

<section class="shell py-8 sm:py-10">
	<a href={resolve('/judge')} class="text-action mb-6">
		<ArrowLeft size={12} aria-hidden="true" /> Back to review queue
	</a>

	{#if !submission}
		<div class="panel px-6 py-12 text-center">
			<p class="machine-label mb-3 text-secondary">submission.not_found</p>
			<h1 class="page-title text-ink">This project is unavailable_</h1>
			<p class="mt-3 text-muted">Return to the review queue or contact the organiser.</p>
			<a href={resolve('/judge')} class="btn btn-secondary mt-5">Return to queue</a>
		</div>
	{:else}
		<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="machine-label mb-2">judge.review / {team?.code.toLowerCase()}</p>
				<h1 class="page-title text-ink">{submission.projectName}</h1>
				<p class="mt-3 text-muted">
					{team?.name ?? 'Unknown team'} · {submission.projectType === 'full-stack'
						? 'Full-stack'
						: 'Frontend-only'} project · maximum
					{PROJECT_CAPS[submission.projectType]} points
				</p>
			</div>
			<span
				class="inline-flex items-center gap-2 border border-line bg-surface px-3 py-2 text-xs uppercase {submitted
					? 'text-success'
					: 'text-warning'}"
			>
				<span class:status-dot={submitted} class:status-ring={!submitted} aria-hidden="true"></span>
				{submitted
					? 'Review submitted'
					: existing?.status === 'draft'
						? 'In progress'
						: 'Not started'}
			</span>
		</div>

		<div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
			<div class="min-w-0 space-y-5">
				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">project.brief</span>
						<span class="text-xs text-muted">
							Submitted {formatSubmittedAt(submission.submittedAt)}
						</span>
					</div>
					<div class="space-y-5 px-5 py-5">
						<div class="flex flex-wrap gap-3">
							<a
								class="btn btn-primary"
								href={submission.appUrl}
								target="_blank"
								rel="external noreferrer"
							>
								Open application <ExternalLink size={13} aria-hidden="true" />
							</a>
							{#if submission.backendUrl}
								<a
									class="btn btn-secondary"
									href={submission.backendUrl}
									target="_blank"
									rel="external noreferrer"
								>
									Backend <ExternalLink size={13} aria-hidden="true" />
								</a>
							{/if}
						</div>

						<div>
							<p class="machine-label mb-1">About the project</p>
							<p class="text-sm leading-relaxed whitespace-pre-line text-muted">
								{submission.about}
							</p>
						</div>
						<div>
							<p class="machine-label mb-1">Challenge and solution</p>
							<p class="text-sm leading-relaxed whitespace-pre-line text-muted">
								{submission.challenge}
							</p>
						</div>
						<div>
							<p class="machine-label mb-2">Repositories</p>
							<div class="space-y-2">
								{#each submission.repositories as repository, index (repository + index)}
									<a
										class="text-action block break-all text-accent"
										href={repository}
										target="_blank"
										rel="external noreferrer"
									>
										{repository}
										<ExternalLink size={10} aria-hidden="true" />
									</a>
								{/each}
							</div>
						</div>
						<div>
							<p class="machine-label mb-2">Presentation</p>
							<a
								class="text-action break-all text-accent"
								href={submission.videoUrl}
								target="_blank"
								rel="external noreferrer"
							>
								{submission.videoUrl}
								<ExternalLink size={10} aria-hidden="true" />
							</a>
						</div>
					</div>
				</div>

				<div class="panel">
					<div class="panel-header">
						<span class="machine-label text-accent">commit.snapshot</span>
						<span class="text-xs text-muted">JUDGED AS OF SUBMISSION</span>
					</div>
					<div class="overflow-x-auto">
						<table class="data-table min-w-[520px]">
							<thead>
								<tr>
									<th>Repository</th>
									<th>Branch</th>
									<th>Commit</th>
								</tr>
							</thead>
							<tbody>
								{#each submission.commitSnapshot as commit (commit.repositoryUrl)}
									<tr>
										<td class="text-xs break-all">{commit.repositoryUrl}</td>
										<td class="font-mono text-xs">{commit.defaultBranch}</td>
										<td class="font-mono text-xs">{commit.commitSha}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<div class="border-t border-line px-4 py-3">
						<p class="text-xs text-muted">
							Commit capture is currently a demo snapshot. The Go API will resolve the immutable
							commit at submission time.
						</p>
					</div>
				</div>
			</div>

			{#if submitted && existing}
				<div class="panel min-w-0">
					<div class="panel-header">
						<span class="machine-label text-success">your.submitted.review</span>
						<span class="text-xs text-muted">FINAL</span>
					</div>
					<div class="px-5 py-5">
						<div class="mb-5 flex items-start gap-3">
							<div
								class="flex size-10 shrink-0 items-center justify-center border border-success-border bg-success-surface text-success"
							>
								<Check size={18} aria-hidden="true" />
							</div>
							<div>
								<p class="font-semibold text-ink">Your score is locked</p>
								<p class="mt-1 text-xs text-muted">
									Submitted {existing.submittedAt ? formatSubmittedAt(existing.submittedAt) : ''}
								</p>
							</div>
						</div>

						<div class="space-y-2 border border-line">
							{#each RUBRIC as criterion (criterion.key)}
								<div
									class="flex items-center justify-between border-b border-line px-4 py-2.5 last:border-b-0"
								>
									<span class="text-sm text-muted">{criterion.label}</span>
									<span class="font-mono text-sm text-ink">
										{existing.scores[criterion.key]} / {criterion.max}
									</span>
								</div>
							{/each}
							<div class="flex items-center justify-between border-t border-line px-4 py-2.5">
								<span class="text-sm text-muted">Slop penalty</span>
								<span class="font-mono text-sm text-ink">{existing.slopPenalty}</span>
							</div>
						</div>

						<div
							class="mt-4 flex items-center justify-between border border-accent bg-selected px-4 py-3"
						>
							<span class="text-sm font-semibold text-ink">Final score</span>
							<span class="font-mono text-lg text-accent">
								{scoreBreakdown(existing.scores, existing.slopPenalty, submission.projectType)
									.final}
								/ {PROJECT_CAPS[submission.projectType]}
							</span>
						</div>

						<div class="mt-5 space-y-4 border-t border-line pt-4">
							<div>
								<p class="machine-label mb-1">Strengths</p>
								<p class="text-sm leading-relaxed text-muted">{existing.feedback.strengths}</p>
							</div>
							<div>
								<p class="machine-label mb-1">Improvements</p>
								<p class="text-sm leading-relaxed text-muted">{existing.feedback.improvements}</p>
							</div>
							{#if existing.feedback.overall}
								<div>
									<p class="machine-label mb-1">Overall</p>
									<p class="text-sm leading-relaxed text-muted">{existing.feedback.overall}</p>
								</div>
							{/if}
						</div>

						<div class="mt-5">
							<Notice tone="info">
								This review is hidden from other judges and is released to the team only after the
								organiser publishes results.
							</Notice>
						</div>
					</div>
				</div>
			{:else}
				<form class="panel min-w-0" onsubmit={prepareFinal} novalidate>
					<div class="panel-header">
						<span class="machine-label text-accent">scorecard</span>
						<span
							class="flex items-center gap-2 font-mono text-sm {provisional
								? 'text-warning'
								: 'text-accent'}"
						>
							{breakdown.final} / {breakdown.cap}
							{#if provisional}
								<span role="status" class="text-[11px] tracking-[0.08em] uppercase">
									provisional
								</span>
							{/if}
						</span>
					</div>
					<div class="px-5 py-5">
						{#if feedbackMessage}
							<div class="mb-5">
								<Notice tone={feedbackSuccess ? 'success' : 'danger'}>{feedbackMessage}</Notice>
							</div>
						{/if}

						<fieldset class="space-y-4">
							<legend class="sr-only">Scoring criteria</legend>
							{#each RUBRIC as criterion (criterion.key)}
								<div class="border-b border-line pb-4 last:border-b-0">
									<div class="flex items-start justify-between gap-4">
										<div class="min-w-0">
											<label class="text-sm font-semibold text-ink" for={`score-${criterion.key}`}>
												{criterion.label}
											</label>
											<p class="mt-1 text-xs leading-relaxed text-muted">{criterion.description}</p>
										</div>
										<div class="flex shrink-0 items-center gap-2">
											<input
												id={`score-${criterion.key}`}
												class="input w-20 text-right"
												class:is-invalid={fieldErrors[criterion.key]}
												type="number"
												min="0"
												max={criterion.max}
												step="1"
												value={scoreInputs[criterion.key]}
												oninput={(event) => updateScore(criterion.key, event.currentTarget)}
												onfocus={(event) => event.currentTarget.select()}
												disabled={criterion.key === 'backendDeployment' &&
													submission.projectType === 'frontend-only'}
												aria-invalid={Boolean(fieldErrors[criterion.key])}
												aria-describedby={fieldErrors[criterion.key]
													? `score-${criterion.key}-error`
													: undefined}
												aria-required={criterion.key === 'backendDeployment' &&
												submission.projectType === 'frontend-only'
													? undefined
													: 'true'}
											/>
											<span class="w-10 font-mono text-xs text-muted">/ {criterion.max}</span>
										</div>
									</div>
									{#if fieldErrors[criterion.key]}
										<p id={`score-${criterion.key}-error`} class="field-error" role="alert">
											{fieldErrors[criterion.key]}
										</p>
									{:else if criterion.key === 'backendDeployment' && submission.projectType === 'frontend-only'}
										<p class="field-help">Not applicable to a frontend-only submission.</p>
									{/if}
								</div>
							{/each}
						</fieldset>

						<div class="mt-5">
							<label class="field-label" for="slop-penalty">
								Slop penalty (0–{SLOP_MAX} points)
							</label>
							<input
								id="slop-penalty"
								class="input"
								class:is-invalid={fieldErrors.slopPenalty}
								type="number"
								min="0"
								max={SLOP_MAX}
								step="1"
								value={slopInput}
								oninput={(event) => updateSlop(event.currentTarget)}
								onfocus={(event) => event.currentTarget.select()}
								aria-invalid={Boolean(fieldErrors.slopPenalty)}
								aria-describedby={fieldErrors.slopPenalty
									? 'slop-penalty-help slop-penalty-error'
									: 'slop-penalty-help'}
							/>
							<p id="slop-penalty-help" class="field-help">
								Use for generic design, meaningless complexity, or an overall lack of
								intentionality. The deduction is applied as −{Math.abs(slopDeduction)}.
							</p>
							{#if fieldErrors.slopPenalty}
								<p id="slop-penalty-error" class="field-error" role="alert">
									{fieldErrors.slopPenalty}
								</p>
							{/if}
						</div>

						<div class="mt-5 border border-line bg-canvas px-4 py-3">
							<div class="flex items-center justify-between text-sm text-muted">
								<span>Criteria subtotal</span><span class="font-mono">{breakdown.subtotal}</span>
							</div>
							<div class="mt-2 flex items-center justify-between text-sm text-muted">
								<span>Slop penalty</span><span class="font-mono">
									{-Math.abs(slopDeduction)}
								</span>
							</div>
							<div class="mt-3 flex items-center justify-between border-t border-line pt-3">
								<span class="font-semibold text-ink">Final score</span>
								<span class="font-mono text-lg text-accent">
									{breakdown.final} / {breakdown.cap}
								</span>
							</div>
						</div>

						<div class="mt-6 space-y-4">
							<div>
								<label class="field-label" for="feedback-strengths">Strengths *</label>
								<textarea
									id="feedback-strengths"
									class="textarea"
									class:is-invalid={errors.strengths}
									bind:value={feedback.strengths}
									oninput={(event) => clearFeedbackError('strengths', event.currentTarget.value)}
									placeholder="What did this team do particularly well?"
									aria-invalid={Boolean(errors.strengths)}
									aria-describedby={errors.strengths ? 'feedback-strengths-error' : undefined}
									aria-required="true"></textarea>
								{#if errors.strengths}
									<p id="feedback-strengths-error" class="field-error" role="alert">
										{errors.strengths}
									</p>
								{/if}
							</div>
							<div>
								<label class="field-label" for="feedback-improvements">Improvements *</label>
								<textarea
									id="feedback-improvements"
									class="textarea"
									class:is-invalid={errors.improvements}
									bind:value={feedback.improvements}
									oninput={(event) => clearFeedbackError('improvements', event.currentTarget.value)}
									placeholder="What could the team improve or consider next?"
									aria-invalid={Boolean(errors.improvements)}
									aria-describedby={errors.improvements ? 'feedback-improvements-error' : undefined}
									aria-required="true"></textarea>
								{#if errors.improvements}
									<p id="feedback-improvements-error" class="field-error" role="alert">
										{errors.improvements}
									</p>
								{/if}
							</div>
							<div>
								<label class="field-label" for="feedback-overall">Overall comment</label>
								<textarea
									id="feedback-overall"
									class="textarea min-h-[100px]"
									bind:value={feedback.overall}
									placeholder="Optional summary for the team."></textarea>
							</div>
						</div>

						<button type="submit" class="btn btn-primary mt-5 w-full">
							<LockKeyhole size={14} aria-hidden="true" /> Review final score
						</button>
					</div>
				</form>
			{/if}
		</div>
	{/if}
</section>

<Modal open={confirmOpen} title="Submit final review?" onclose={() => (confirmOpen = false)}>
	<div class="space-y-4">
		<div class="flex items-start gap-3">
			<ShieldCheck class="mt-0.5 shrink-0 text-accent" size={19} aria-hidden="true" />
			<p class="text-sm text-ink">
				Submit your independent review for {team?.name ?? 'this project'}. Once confirmed, the score
				cannot be changed by you.
			</p>
		</div>
		<div class="border border-line bg-canvas px-4 py-3">
			{#each RUBRIC as criterion (criterion.key)}
				<div class="flex justify-between py-1 text-xs">
					<span class="text-muted">{criterion.label}</span>
					<span class="font-mono text-ink">{scores[criterion.key]} / {criterion.max}</span>
				</div>
			{/each}
			<div class="mt-2 flex justify-between border-t border-line pt-2 text-xs">
				<span class="text-muted">Slop penalty</span>
				<span class="font-mono text-ink">−{Math.abs(slopDeduction)}</span>
			</div>
			<div class="mt-2 flex justify-between border-t border-line pt-2">
				<span class="font-semibold text-ink">Final score</span>
				<span class="font-mono text-accent">{breakdown.final} / {breakdown.cap}</span>
			</div>
		</div>
		{#if breakdown.subtotal === 0}
			<Notice tone="warning" title="All criteria are zero">
				Every scoring criterion is currently zero. Confirm that this is intentional before
				submitting.
			</Notice>
		{/if}
		<label class="flex items-start gap-3 text-sm text-muted">
			<input type="checkbox" class="mt-1" bind:checked={finalConfirmed} />
			I understand this review is final and will be shared with the team after results are released.
		</label>
	</div>
	{#snippet footer()}
		<button type="button" class="btn btn-secondary" onclick={() => (confirmOpen = false)}>
			Keep editing
		</button>
		<button type="button" class="btn btn-primary" onclick={submitFinal} disabled={!finalConfirmed}>
			<Check size={14} aria-hidden="true" /> Confirm final review
		</button>
	{/snippet}
</Modal>
