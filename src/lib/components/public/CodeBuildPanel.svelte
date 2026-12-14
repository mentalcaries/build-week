<script lang="ts">
	import { onMount } from 'svelte';
	import {
		characterAt,
		sliceTokens,
		tokenLength,
		typingDelay,
		type CodeToken
	} from './code-typing.js';

	interface Scene {
		title: string;
		complete: string;
		lines: CodeToken[][];
	}

	const scenes: Scene[] = [
		{
			title: 'week.build.ts',
			complete: 'shipped',
			lines: [
				[{ text: '// week.build.ts', tone: 'comment' }],
				[
					{ text: 'type ', tone: 'keyword' },
					{ text: 'Entry', tone: 'plain' },
					{ text: ' = ', tone: 'punct' },
					{ text: 'Team', tone: 'plain' },
					{ text: ' | ', tone: 'punct' },
					{ text: 'null', tone: 'keyword' }
				],
				[],
				[
					{ text: 'export ', tone: 'keyword' },
					{ text: 'async function ', tone: 'keyword' },
					{ text: 'run', tone: 'function' },
					{ text: '(e: ', tone: 'plain' },
					{ text: 'Entry', tone: 'plain' },
					{ text: ') {', tone: 'punct' }
				],
				[
					{ text: '  const ', tone: 'keyword' },
					{ text: 'team', tone: 'plain' },
					{ text: ' = ', tone: 'punct' },
					{ text: 'e', tone: 'plain' },
					{ text: ' ?? ', tone: 'punct' },
					{ text: 'match', tone: 'function' },
					{ text: '()', tone: 'punct' }
				],
				[
					{ text: '  await ', tone: 'keyword' },
					{ text: 'build', tone: 'function' },
					{ text: '(team)', tone: 'plain' }
				],
				[
					{ text: '  await ', tone: 'keyword' },
					{ text: 'test', tone: 'function' },
					{ text: '(team)', tone: 'plain' }
				],
				[
					{ text: '  await ', tone: 'keyword' },
					{ text: 'ship', tone: 'function' },
					{ text: '(team)', tone: 'plain' }
				],
				[{ text: '}', tone: 'punct' }]
			]
		},
		{
			title: 'team.spec.ts',
			complete: '1 passed',
			lines: [
				[{ text: '// team.spec.ts', tone: 'comment' }],
				[
					{ text: 'describe', tone: 'function' },
					{ text: '(', tone: 'punct' },
					{ text: "'a team'", tone: 'string' },
					{ text: ', ', tone: 'punct' },
					{ text: '() =>', tone: 'punct' },
					{ text: ' {', tone: 'punct' }
				],
				[
					{ text: '  const ', tone: 'keyword' },
					{ text: 'team', tone: 'plain' },
					{ text: ' = ', tone: 'punct' },
					{ text: 'entry.team', tone: 'plain' },
					{ text: ' ?? ', tone: 'punct' },
					{ text: 'match', tone: 'function' },
					{ text: '()', tone: 'punct' }
				],
				[],
				[
					{ text: '  it', tone: 'function' },
					{ text: '(', tone: 'punct' },
					{ text: "'can ship'", tone: 'string' },
					{ text: ', ', tone: 'punct' },
					{ text: '() =>', tone: 'punct' },
					{ text: ' {', tone: 'punct' }
				],
				[
					{ text: '    expect', tone: 'function' },
					{ text: '(', tone: 'punct' },
					{ text: 'ship', tone: 'function' },
					{ text: '(team)', tone: 'plain' },
					{ text: ')', tone: 'punct' },
					{ text: '.toBe', tone: 'function' },
					{ text: '(', tone: 'punct' },
					{ text: 'true', tone: 'keyword' },
					{ text: ')', tone: 'punct' }
				],
				[{ text: '  })', tone: 'punct' }],
				[{ text: '})', tone: 'punct' }]
			]
		}
	];

	let sceneIndex = $state(0);
	let completedLines = $state<CodeToken[][]>([]);
	let typedCount = $state(0);
	let phase = $state<'typing' | 'complete' | 'wiping'>('typing');
	let reduced = $state(false);

	const scene = $derived(scenes[sceneIndex]);
	const activeLine = $derived(scene.lines[completedLines.length] as CodeToken[] | undefined);
	const typedTokens = $derived(activeLine ? sliceTokens(activeLine, typedCount) : []);

	let timer: ReturnType<typeof setTimeout> | undefined;
	let paused = false;
	let disposed = false;
	let started = false;

	function cancelTimer() {
		if (timer) {
			clearTimeout(timer);
			timer = undefined;
		}
	}

	function schedule(action: () => void, delay: number) {
		cancelTimer();
		if (paused || reduced || disposed) return;
		timer = setTimeout(() => {
			timer = undefined;
			if (!paused && !reduced && !disposed) action();
		}, delay);
	}

	function beginScene(index: number) {
		if (disposed) return;
		sceneIndex = index;
		completedLines = [];
		typedCount = 0;
		phase = 'typing';
		schedule(step, 160);
	}

	function step() {
		if (disposed) return;
		const current = scenes[sceneIndex];
		const lineIndex = completedLines.length;

		if (lineIndex >= current.lines.length) {
			finishScene();
			return;
		}

		const line = current.lines[lineIndex];
		const total = tokenLength(line);

		if (typedCount < total) {
			const char = characterAt(line, typedCount);
			typedCount += 1;
			schedule(step, typingDelay(char));
			return;
		}

		completedLines = [...completedLines, line];
		typedCount = 0;

		if (completedLines.length >= current.lines.length) {
			finishScene();
			return;
		}

		schedule(step, 90);
	}

	function finishScene() {
		phase = 'complete';
		schedule(() => {
			phase = 'wiping';
			schedule(() => beginScene((sceneIndex + 1) % scenes.length), 200);
		}, 1100);
	}

	function showStatic() {
		cancelTimer();
		sceneIndex = 0;
		completedLines = scenes[0]?.lines ?? [];
		typedCount = 0;
		phase = 'complete';
	}

	function resume() {
		if (reduced || disposed) return;
		if (phase === 'typing') schedule(step, 180);
		else beginScene((sceneIndex + 1) % scenes.length);
	}

	onMount(() => {
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		const syncMotion = () => {
			reduced = media.matches;
			if (reduced) {
				showStatic();
			} else if (!started) {
				started = true;
				beginScene(0);
			} else {
				beginScene(sceneIndex);
			}
		};
		const syncVisibility = () => {
			if (document.hidden) {
				paused = true;
				cancelTimer();
			} else {
				paused = false;
				resume();
			}
		};

		media.addEventListener('change', syncMotion);
		document.addEventListener('visibilitychange', syncVisibility);
		syncMotion();
		if (document.hidden) {
			paused = true;
			cancelTimer();
		}

		return () => {
			disposed = true;
			cancelTimer();
			media.removeEventListener('change', syncMotion);
			document.removeEventListener('visibilitychange', syncVisibility);
		};
	});
</script>

<div class="code-panel" aria-hidden="true" data-testid="code-build-panel">
	<div class="code-header">
		<span class="file"><span class="file-mark">▣</span> {scene.title}</span>
		<span class="state" class:complete={phase !== 'typing'}>
			<span class="state-dot"></span>
			<span>{phase === 'typing' ? 'building' : `✓ ${scene.complete}`}</span>
		</span>
	</div>

	<div class="code-viewport" class:wiping={phase === 'wiping'}>
		<div class="code-content">
			{#each completedLines as line, lineIndex (lineIndex)}
				<div class="code-line">
					<span class="line-number">{String(lineIndex + 1).padStart(2, '0')}</span>
					<!-- prettier-ignore -->
					<code>{#each line as token, tokenIndex (tokenIndex)}<span class="token token-{token.tone ?? 'plain'}">{token.text}</span>{/each}</code>
				</div>
			{/each}

			{#if activeLine && phase === 'typing'}
				<div class="code-line">
					<span class="line-number">{String(completedLines.length + 1).padStart(2, '0')}</span>
					<!-- prettier-ignore -->
					<code>{#each typedTokens as token, tokenIndex (tokenIndex)}<span class="token token-{token.tone ?? 'plain'}">{token.text}</span>{/each}<span class="caret"></span></code>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.code-panel {
		--line-height: 24px;
		--visible-lines: 9;
		width: 100%;
		max-width: 590px;
		overflow: hidden;
		border: 1px solid var(--hs-border);
		background: var(--hs-surface);
		color: var(--hs-text);
	}

	.code-header {
		display: flex;
		height: 34px;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		border-bottom: 1px solid var(--hs-border);
		background: var(--hs-bar);
		padding: 0 12px;
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.file {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		color: var(--hs-text);
	}

	.file-mark {
		color: var(--hs-accent);
		font-size: 9px;
	}

	.state {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--hs-muted);
	}

	.state-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--hs-accent);
		animation: status-pulse 2s ease-in-out infinite;
	}

	.state.complete .state-dot {
		background: var(--hs-success);
		animation: none;
	}

	.code-viewport {
		height: calc(var(--line-height) * var(--visible-lines));
		overflow: hidden;
		background: var(--hs-canvas);
	}

	.code-content {
		min-height: 100%;
	}

	.code-viewport.wiping .code-content {
		animation: code-wipe 200ms cubic-bezier(0.4, 0, 0.6, 1) forwards;
	}

	.code-line {
		display: flex;
		height: var(--line-height);
		min-height: var(--line-height);
		align-items: center;
		gap: 10px;
		padding: 0 13px;
		font-family: var(--font-mono);
		font-size: 12px;
		line-height: var(--line-height);
		white-space: pre;
	}

	.line-number {
		width: 16px;
		flex: 0 0 16px;
		color: var(--hs-muted);
		font-size: 9px;
		opacity: 0.7;
		user-select: none;
	}

	code {
		font: inherit;
	}

	.caret {
		display: inline-block;
		width: 2px;
		height: 1.05em;
		margin-left: 1px;
		vertical-align: -0.15em;
		background: var(--hs-accent);
		animation: caret-blink 1.05s steps(1, end) infinite;
	}

	.token-plain {
		color: var(--hs-text);
	}

	.token-keyword {
		color: var(--hs-accent);
	}

	.token-function {
		color: var(--hs-secondary);
	}

	.token-string {
		color: var(--hs-info);
	}

	.token-comment {
		color: var(--hs-muted);
	}

	.token-punct {
		color: var(--hs-muted);
	}

	@media (prefers-reduced-motion: reduce) {
		.state-dot {
			animation: none;
			background: var(--hs-success);
		}

		.code-viewport.wiping .code-content {
			animation: none;
		}
	}

	@keyframes code-wipe {
		to {
			clip-path: inset(0 0 0 100%);
		}
	}

	@keyframes status-pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.35;
		}
	}

	@keyframes caret-blink {
		0%,
		49.99% {
			opacity: 1;
		}
		50%,
		99.99% {
			opacity: 0;
		}
		100% {
			opacity: 1;
		}
	}
</style>
