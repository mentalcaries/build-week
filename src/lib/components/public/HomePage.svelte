<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import PageMetadata from './PageMetadata.svelte';

	let { shareable = false }: { shareable?: boolean } = $props();
	let mounted = $state(false);
	let stage = $state<HTMLElement>();
	let standardsStage = $state<HTMLElement>();
	let progress = $state(0);
	let standardsProgress = $state(0);
	let reduceMotion = $state(false);

	const todo = [
		'Another to-do list app',
		'A tutorial clone',
		'An AI-generated dashboard',
		'Something nobody asked for'
	];

	const cardOpacity = $derived(Math.max(0.28, 1 - Math.max(0, progress - 0.42) / 0.18));
	const copyOpacity = $derived(Math.min(1, Math.max(0, (progress - 0.28) / 0.18)));
	const standardsChapter = $derived(
		standardsProgress < 0.34 ? 0 : standardsProgress < 0.67 ? 1 : 2
	);

	function reveal(node: HTMLElement) {
		if (typeof IntersectionObserver === 'undefined') return;
		node.classList.add('will-reveal');
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add('is-visible');
					observer.unobserve(entry.target);
				}
			},
			{ threshold: 0.18, rootMargin: '0px 0px -8% 0px' }
		);
		observer.observe(node);
		return { destroy: () => observer.disconnect() };
	}

	onMount(() => {
		mounted = true;
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		const onScroll = () => {
			if (stage) {
				const rect = stage.getBoundingClientRect();
				const total = rect.height - window.innerHeight;
				progress = total <= 0 ? 0 : Math.min(1, Math.max(0, -rect.top / total));
			}
			if (standardsStage) {
				const rect = standardsStage.getBoundingClientRect();
				const total = rect.height - window.innerHeight;
				standardsProgress = total <= 0 ? 0 : Math.min(1, Math.max(0, -rect.top / total));
			}
		};

		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<PageMetadata
	title="Build Week"
	description="A week-long hackathon for TripleTen students and graduates to plan, build, and ship a real MVP together."
	canonicalPath={shareable ? '/' : undefined}
/>

<div class="manifesto-page" class:is-mounted={mounted}>
	<section class="hero" aria-labelledby="manifesto-title">
		<div class="hero-inner">
			<p class="eyebrow hero-eyebrow">TRIPLETEN</p>

			<h1 id="manifesto-title" class="hero-title">
				<span class="line"><span>ENGINEER,</span></span>
				<span class="line"><span>NOT VIBE</span></span>
				<span class="line accent"><span>CODER.</span></span>
			</h1>

			<p class="hero-lede">
			Build Week is a week-long community competition for TripleTen students and graduates. Team up,
			get creative, and turn an idea into a working product you can ship.
			</p>

			<div class="hero-actions">
				<a href={resolve('/(site)/register')} class="button button-mint">
					REGISTER <span>→</span>
				</a>
				<a href={resolve('/(site)/about')} class="text-link">
					SEE HOW THE WEEK RUNS <span>→</span>
				</a>
			</div>

			<p class="hero-side" aria-hidden="true">ONE WEEK<br />PLAN<br />BUILD<br />SHIP</p>
		</div>
	</section>

	<section
		class="manifesto-stage"
		bind:this={stage}
		style="--progress: {progress}"
		aria-labelledby="standard-title"
	>
		<div class="manifesto-sticky">
			<div class="manifesto-grid">
				<div class="todo-card" style="opacity: {reduceMotion ? 1 : cardOpacity}">
					<div class="todo-head">
						<span>THE OLD WEEK</span>
						<span class="todo-count">04 ITEMS</span>
					</div>
					<ul>
						{#each todo as item, index (item)}
							<li class:struck={reduceMotion || progress > 0.14 + index * 0.06}>
								<span class="todo-index">{String(index + 1).padStart(2, '0')}</span>
								<span>{item}</span>
							</li>
						{/each}
					</ul>
					<p class="todo-foot">Status: still not a product.</p>
				</div>

				<div class="manifesto-copy" style="opacity: {reduceMotion ? 1 : copyOpacity}">
					<p class="eyebrow">THE MANIFESTO</p>
					<h2 id="standard-title">DON’T BUILD<br />ANOTHER<br />TO-DO LIST.</h2>
					<p>
						To-do lists are boring. A YouTube tutorial is not building. Time to build something
						real. Then record a demo that explains the choices you made.
					</p>
				</div>
			</div>
		</div>
	</section>

	<section class="standards-stage" bind:this={standardsStage} aria-label="The Build Week standard">
		<div class="standards-sticky">
			<div class="standards-rail" class:on-dark={standardsChapter > 0} aria-hidden="true">
				<p class="eyebrow">THE STANDARD</p>
				<ol>
					<li class:active={standardsChapter === 0}><span>01</span> JUDGMENT</li>
					<li class:active={standardsChapter === 1}><span>02</span> THE TEAM</li>
					<li class:active={standardsChapter === 2}><span>03</span> THE FINISH</li>
				</ol>
				<div class="rail-track">
					<span style="width: {(standardsChapter + 1) * 33.333}%"></span>
				</div>
			</div>

			<article class="standard-chapter chapter-1" class:active={standardsChapter === 0}>
				<div class="chapter-inner">
					<div class="chapter-copy">
						<p class="eyebrow">01 / THE STANDARD</p>
						<h2>
							<span>AI IS A TOOL.</span>
							<span>YOU’RE THE ENGINEER.</span>
						</h2>
						<p>
							Prompting gets you some of the way, but judgment is the real skill. You still own the
							architecture, the review, and the reason it works.
						</p>
					</div>
					<div class="chapter-visual" aria-hidden="true">
						<span class="word-old">PROMPT</span>
						<span class="word-new">DECISION</span>
					</div>
				</div>
			</article>

			<article class="standard-chapter chapter-2" class:active={standardsChapter === 1}>
				<div class="chapter-inner">
					<div class="chapter-copy">
						<p class="eyebrow">02 / THE TEAM</p>
						<h2>
							<span>SHIP SOMETHING</span>
							<span>REAL, WITH A TEAM.</span>
						</h2>
						<p>
							Slop doesn’t impress anyone. Build something practical and creative. Show off your
							problem-solving abilities.
						</p>
					</div>
					<div class="chapter-visual" aria-hidden="true">
						<span class="word-old">SLOP</span>
						<span class="word-new">SHIPPED</span>
					</div>
				</div>
			</article>

			<article class="standard-chapter chapter-3" class:active={standardsChapter === 2}>
				<div class="chapter-inner">
					<div class="chapter-copy">
						<p class="eyebrow">03 / THE FINISH</p>
						<h2>
							<span>FINISHED</span>
							<span>BEATS PERFECT.</span>
						</h2>
						<p>
							A small thing that works is worth more than an ambitious thing that almost does. The
							deadline is part of the lesson.
						</p>
					</div>
					<div class="chapter-visual" aria-hidden="true">
						<span class="word-old">PERFECT</span>
						<span class="word-new">FINISHED</span>
					</div>
				</div>
			</article>
		</div>
	</section>

	<section class="close" aria-labelledby="close-title">
		<div class="close-inner">
			<div class="close-copy">
				<p class="eyebrow">THE WEEK IS THE POINT.</p>
				<h2 id="close-title">YOUR PORTFOLIO IS WAITING TO SHOW OFF YOUR NEW PROJECT.</h2>
				<p>
					You bring the ambition. We bring the deadline. Join a team and build the thing you’ll talk
					about in your next interview.
				</p>
				<div class="close-actions">
					<a href={resolve('/(site)/register')} class="button button-mint">
						REGISTER <span>→</span>
					</a>
					<a href={resolve('/(site)/rules')} class="text-link">READ THE RULES <span>→</span></a>
				</div>
				<p class="close-micro">Teams fill fast. Bring ambition, not a finished idea.</p>
			</div>

			<div class="portfolio" aria-hidden="true" use:reveal>
				<div class="portfolio-chrome">
					<span></span><span></span><span></span>
					<code>your-portfolio.dev</code>
				</div>
				<p class="portfolio-label">SELECTED WORK / 2027</p>
				<div class="portfolio-row">
					<span>01</span><strong>Pocket Garden</strong><em>SHIPPED</em>
				</div>
				<div class="portfolio-row">
					<span>02</span><strong>Civic Signal</strong><em>SHIPPED</em>
				</div>
				<div class="portfolio-row"><span>03</span><strong>Route Notes</strong><em>SHIPPED</em></div>
				<p class="portfolio-foot">REAL PROJECTS. REAL DECISIONS. REAL FEEDBACK.</p>
			</div>
		</div>
	</section>
</div>

<style>
	.manifesto-page {
		--m-ink: #0b1620;
		--m-paper: #f7f4ee;
		--m-teal: #0b6b5f;
		--m-mint: #64fce2;
		--m-muted: #59616d;
		--m-line: #d5cec1;
		--m-pale: #a9d8c9;
		overflow: clip;
	}

	.hero {
		background: var(--m-ink);
		color: var(--m-paper);
		min-height: min(860px, 92vh);
		display: flex;
		align-items: center;
		position: relative;
	}

	.hero-inner {
		width: min(1280px, calc(100% - 48px));
		margin: 0 auto;
		padding: 72px 0 88px;
		position: relative;
	}

	.eyebrow {
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 500;
		letter-spacing: 0.16em;
		text-transform: uppercase;
	}

	.hero-eyebrow {
		color: var(--m-mint);
		margin: 0 0 26px;
	}

	.hero-title {
		font-family: var(--font-display);
		font-size: clamp(4.4rem, 11vw, 10rem);
		font-weight: 700;
		line-height: 0.86;
		letter-spacing: -0.035em;
		text-transform: uppercase;
		margin: 0;
	}

	.hero-title .line {
		display: block;
		overflow: hidden;
	}

	.hero-title .line > span {
		display: block;
		transform: translateY(105%);
		transition: transform 720ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.hero-title .line:nth-child(2) > span {
		transition-delay: 80ms;
	}

	.hero-title .line:nth-child(3) > span {
		transition-delay: 160ms;
	}

	.is-mounted .hero-title .line > span {
		transform: translateY(0);
	}

	.hero-title .accent {
		color: var(--m-mint);
	}

	.hero-lede {
		max-width: 740px;
		margin: 42px 0 0;
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 18px;
		line-height: 1.6;
		opacity: 0;
		transform: translateY(12px);
		transition:
			opacity 500ms ease 320ms,
			transform 500ms ease 320ms;
	}

	.is-mounted .hero-lede {
		opacity: 1;
		transform: translateY(0);
	}

	.hero-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 22px;
		margin-top: 38px;
		opacity: 0;
		transition: opacity 500ms ease 460ms;
	}

	.is-mounted .hero-actions {
		opacity: 1;
	}

	.button {
		display: inline-flex;
		align-items: center;
		gap: 18px;
		padding: 15px 24px;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-decoration: none;
		text-transform: uppercase;
		transition:
			background 180ms ease,
			color 180ms ease;
	}

	.button-mint {
		background: var(--m-mint);
		color: var(--m-ink);
	}

	.button-mint:hover {
		background: var(--m-paper);
	}

	.text-link {
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-decoration: none;
		text-transform: uppercase;
	}

	.text-link:hover {
		color: var(--m-mint);
	}

	.hero-side {
		position: absolute;
		right: 0;
		bottom: 92px;
		color: var(--m-mint);
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.18em;
		line-height: 1.8;
		text-align: right;
	}

	.manifesto-stage {
		height: 240vh;
		background: var(--m-paper);
		color: var(--m-ink);
		position: relative;
	}

	.manifesto-sticky {
		position: sticky;
		top: 0;
		min-height: 100vh;
		display: flex;
		align-items: center;
		padding: 64px 0;
	}

	.manifesto-grid {
		width: min(1240px, calc(100% - 48px));
		margin: 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: clamp(40px, 8vw, 110px);
		align-items: center;
	}

	.todo-card {
		border: 1px solid var(--m-ink);
		padding: 24px;
		background: var(--m-paper);
		transition: opacity 120ms linear;
	}

	.todo-head {
		display: flex;
		justify-content: space-between;
		border-bottom: 1px solid var(--m-ink);
		padding-bottom: 14px;
		font-family: var(--font-mono);
		font-size: 10px;
		font-weight: 500;
		letter-spacing: 0.16em;
	}

	.todo-count {
		color: var(--m-muted);
	}

	.todo-card ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.todo-card li {
		position: relative;
		display: flex;
		gap: 14px;
		border-bottom: 1px solid var(--m-line);
		padding: 18px 0;
		font-family: var(--font-mono);
		font-size: 14px;
		color: var(--m-ink);
	}

	.todo-card li::after {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		height: 2px;
		width: 100%;
		background: var(--m-teal);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 280ms ease;
	}

	.todo-card li.struck {
		color: var(--m-muted);
	}

	.todo-card li.struck::after {
		transform: scaleX(1);
	}

	.todo-index {
		color: var(--m-teal);
		font-size: 10px;
		padding-top: 2px;
	}

	.todo-foot {
		margin: 16px 0 0;
		color: var(--m-muted);
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.manifesto-copy {
		transition: opacity 120ms linear;
	}

	.manifesto-copy .eyebrow {
		color: var(--m-teal);
		margin: 0 0 22px;
	}

	.manifesto-copy h2 {
		margin: 0;
		font-family: var(--font-display);
		font-size: clamp(3rem, 5.4vw, 5.2rem);
		font-weight: 700;
		line-height: 0.9;
		letter-spacing: -0.025em;
	}

	.manifesto-copy > p:last-child {
		max-width: 620px;
		margin: 30px 0 0;
		color: var(--m-muted);
		font-family: var(--font-mono);
		font-size: 16px;
		line-height: 1.65;
	}

	.standards-stage {
		height: 330vh;
		background: var(--m-ink);
		position: relative;
	}

	.standards-sticky {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow: hidden;
	}

	.standards-rail {
		position: absolute;
		top: 50%;
		left: max(24px, calc((100vw - 1240px) / 2));
		z-index: 4;
		width: 104px;
		transform: translateY(-50%);
		color: var(--m-ink);
		transition: color 300ms ease;
	}

	.standards-rail.on-dark {
		color: var(--m-paper);
	}

	.standards-rail .eyebrow {
		margin: 0 0 18px;
		font-size: 9px;
		opacity: 0.6;
	}

	.standards-rail ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.standards-rail li {
		display: flex;
		gap: 8px;
		padding: 5px 0;
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.12em;
		opacity: 0.35;
		transition: opacity 250ms ease;
	}

	.standards-rail li.active {
		opacity: 1;
	}

	.standards-rail li span {
		color: var(--m-mint);
	}

	.standards-rail:not(.on-dark) li span {
		color: var(--m-teal);
	}

	.rail-track {
		height: 1px;
		margin-top: 18px;
		background: currentColor;
		opacity: 0.25;
	}

	.rail-track span {
		display: block;
		height: 1px;
		background: var(--m-mint);
		transition: width 300ms ease;
	}

	.standards-rail:not(.on-dark) .rail-track span {
		background: var(--m-teal);
	}

	.standard-chapter {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		opacity: 0;
		transform: translateY(26px);
		transition:
			opacity 420ms ease,
			transform 420ms cubic-bezier(0.16, 1, 0.3, 1);
		pointer-events: none;
	}

	.standard-chapter.active {
		opacity: 1;
		transform: translateY(0);
		pointer-events: auto;
	}

	.chapter-1 {
		background: var(--m-paper);
		color: var(--m-ink);
		--chapter-muted: #59616d;
		--chapter-eyebrow: #0b6b5f;
		--word-old: #1c2430;
		--word-new: #0b6b5f;
	}

	.chapter-2 {
		background: var(--m-teal);
		color: var(--m-paper);
		--chapter-muted: #a9d8c9;
		--chapter-eyebrow: #64fce2;
		--word-old: #a9d8c9;
		--word-new: #64fce2;
	}

	.chapter-3 {
		background: var(--m-ink);
		color: var(--m-paper);
		--chapter-muted: #a9d8c9;
		--chapter-eyebrow: #64fce2;
		--word-old: #a9d8c9;
		--word-new: #64fce2;
	}

	.chapter-inner {
		width: min(1240px, calc(100% - 48px));
		margin: 0 auto;
		padding-left: 150px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(300px, 0.8fr);
		gap: clamp(32px, 6vw, 80px);
		align-items: center;
	}

	.chapter-copy .eyebrow {
		margin: 0 0 22px;
		color: var(--chapter-eyebrow);
		opacity: 0;
		transform: translateY(8px);
		transition:
			opacity 320ms ease 120ms,
			transform 320ms ease 120ms;
	}

	.chapter-copy h2 {
		margin: 0;
		overflow: hidden;
		font-family: var(--font-display);
		font-size: clamp(2.8rem, 5vw, 4.8rem);
		font-weight: 700;
		line-height: 0.92;
		letter-spacing: -0.03em;
	}

	.chapter-copy h2 span {
		display: block;
		transform: translateY(112%);
		transition: transform 650ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.chapter-copy h2 span:nth-child(2) {
		transition-delay: 90ms;
	}

	.chapter-copy > p:last-child {
		max-width: 620px;
		margin: 26px 0 0;
		color: var(--chapter-muted);
		font-family: var(--font-mono);
		font-size: 15px;
		line-height: 1.65;
		opacity: 0;
		transform: translateY(12px);
		transition:
			opacity 380ms ease 220ms,
			transform 380ms ease 220ms;
	}

	.standard-chapter.active .chapter-copy .eyebrow,
	.standard-chapter.active .chapter-copy h2 span,
	.standard-chapter.active .chapter-copy > p:last-child {
		opacity: 1;
		transform: none;
	}

	.chapter-visual {
		position: relative;
		height: 360px;
		display: flex;
		align-items: center;
		justify-content: flex-end;
	}

	.word-old,
	.word-new {
		position: absolute;
		right: 0;
		font-family: var(--font-display);
		font-size: clamp(3.8rem, 8vw, 7.2rem);
		font-weight: 700;
		line-height: 0.85;
		letter-spacing: -0.05em;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.word-old {
		color: transparent;
		-webkit-text-stroke: 1px var(--word-old);
		opacity: 0.35;
		transition:
			opacity 450ms ease,
			transform 600ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	.word-old::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 54%;
		height: 4px;
		background: var(--word-new);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 500ms ease 160ms;
	}

	.word-new {
		color: var(--word-new);
		opacity: 0;
		transform: translateY(36px) scale(0.96);
		transition:
			opacity 320ms ease 220ms,
			transform 500ms cubic-bezier(0.16, 1, 0.3, 1) 220ms;
	}

	.standard-chapter.active .word-old {
		opacity: 0.12;
		transform: translateX(-12%) rotate(-3deg);
	}

	.standard-chapter.active .word-old::after {
		transform: scaleX(1);
	}

	.standard-chapter.active .word-new {
		opacity: 1;
		transform: none;
	}

	:global(.will-reveal) {
		opacity: 0;
		transform: translateY(18px);
		transition:
			opacity 500ms ease,
			transform 500ms ease;
	}

	:global(.will-reveal.is-visible) {
		opacity: 1;
		transform: translateY(0);
	}

	.close {
		background: var(--m-ink);
		color: var(--m-paper);
		padding: 94px 0;
	}

	.close-inner {
		width: min(1240px, calc(100% - 48px));
		margin: 0 auto;
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(320px, 0.85fr);
		gap: clamp(40px, 7vw, 96px);
		align-items: center;
	}

	.close-copy .eyebrow {
		color: var(--m-mint);
		margin: 0 0 22px;
	}

	.close-copy h2 {
		margin: 0;
		max-width: 820px;
		font-family: var(--font-display);
		font-size: clamp(2.6rem, 5vw, 4.4rem);
		font-weight: 700;
		line-height: 0.94;
		letter-spacing: -0.025em;
	}

	.close-copy > p:not(.eyebrow, .close-micro) {
		max-width: 620px;
		margin: 28px 0 0;
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 16px;
		line-height: 1.6;
	}

	.close-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 22px;
		margin-top: 34px;
	}

	.close-actions .text-link {
		color: var(--m-paper);
	}

	.close-micro {
		margin: 20px 0 0;
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.08em;
	}

	.portfolio {
		border: 1px solid var(--m-pale);
		background: var(--m-ink);
		padding: 0 0 18px;
	}

	.portfolio-chrome {
		display: flex;
		align-items: center;
		gap: 8px;
		border-bottom: 1px solid #33433b;
		padding: 12px 14px;
	}

	.portfolio-chrome > span {
		width: 7px;
		height: 7px;
		background: var(--m-teal);
	}

	.portfolio-chrome code {
		margin-left: 8px;
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 10px;
	}

	.portfolio-label {
		margin: 18px 18px 10px;
		color: var(--m-mint);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.16em;
	}

	.portfolio-row {
		display: grid;
		grid-template-columns: 28px minmax(0, 1fr) auto;
		gap: 12px;
		align-items: baseline;
		border-top: 1px solid #33433b;
		padding: 15px 18px;
	}

	.portfolio-row span,
	.portfolio-row em {
		font-family: var(--font-mono);
		font-size: 9px;
		font-style: normal;
		letter-spacing: 0.1em;
		color: var(--m-pale);
	}

	.portfolio-row strong {
		font-family: var(--font-display);
		font-size: 18px;
		font-weight: 600;
		color: var(--m-paper);
	}

	.portfolio-row em {
		color: var(--m-mint);
	}

	.portfolio-foot {
		margin: 16px 18px 0;
		color: var(--m-pale);
		font-family: var(--font-mono);
		font-size: 9px;
		letter-spacing: 0.12em;
	}

	@media (max-width: 900px) {
		.manifesto-stage {
			height: auto;
		}

		.manifesto-sticky {
			position: static;
			min-height: 0;
			padding: 72px 0;
		}

		.manifesto-grid,
		.close-inner {
			grid-template-columns: 1fr;
		}

		.todo-card,
		.manifesto-copy {
			opacity: 1 !important;
		}

		.standards-stage {
			height: auto;
		}

		.standards-sticky {
			position: static;
			height: auto;
			overflow: visible;
		}

		.standards-rail {
			display: none;
		}

		.standard-chapter {
			position: relative;
			inset: auto;
			min-height: 0;
			padding: 72px 0;
			opacity: 1;
			transform: none;
			pointer-events: auto;
		}

		.chapter-inner {
			grid-template-columns: 1fr;
			padding-left: 0;
		}

		.chapter-visual {
			height: 220px;
			justify-content: flex-start;
		}

		.word-old,
		.word-new {
			right: auto;
			left: 0;
		}

		.chapter-copy .eyebrow,
		.chapter-copy h2 span,
		.chapter-copy > p:last-child,
		.word-new {
			opacity: 1;
			transform: none;
		}

		.word-old {
			opacity: 0.2;
			transform: none;
		}

		.word-old::after {
			transform: scaleX(1);
		}

		.hero-side {
			display: none;
		}
	}

	@media (min-width: 901px) and (max-height: 700px) {
		.standards-stage {
			height: auto;
		}

		.standards-sticky {
			position: static;
			height: auto;
			overflow: visible;
		}

		.standards-rail {
			display: none;
		}

		.standard-chapter {
			position: relative;
			inset: auto;
			min-height: 0;
			padding: 56px 0;
			opacity: 1;
			transform: none;
			pointer-events: auto;
		}

		.chapter-inner {
			grid-template-columns: 1fr;
			padding-left: 0;
		}

		.chapter-visual {
			height: 200px;
			justify-content: flex-start;
		}

		.word-old,
		.word-new {
			right: auto;
			left: 0;
		}

		.chapter-copy .eyebrow,
		.chapter-copy h2 span,
		.chapter-copy > p:last-child,
		.word-new {
			opacity: 1;
			transform: none;
		}

		.word-old {
			opacity: 0.2;
			transform: none;
		}

		.word-old::after {
			transform: scaleX(1);
		}
	}

	@media (max-width: 560px) {
		.hero-inner,
		.manifesto-grid,
		.chapter-inner,
		.close-inner {
			width: calc(100% - 32px);
		}

		.hero-lede {
			font-size: 16px;
		}

		.todo-card {
			padding: 18px;
		}

		.chapter-visual {
			height: 170px;
		}
	}

	@media (prefers-reduced-motion: reduce), (scripting: none) {
		.manifesto-stage {
			height: auto;
		}

		.manifesto-sticky {
			position: static;
			min-height: 0;
			padding: 72px 0;
		}

		.standards-stage {
			height: auto;
		}

		.standards-sticky {
			position: static;
			height: auto;
			overflow: visible;
		}

		.standards-rail {
			display: none;
		}

		.standard-chapter {
			position: relative;
			inset: auto;
			min-height: 0;
			padding: 72px 0;
			opacity: 1;
			transform: none;
			pointer-events: auto;
		}

		.chapter-inner {
			grid-template-columns: 1fr;
			padding-left: 0;
		}

		.chapter-copy h2 span,
		.chapter-copy .eyebrow,
		.chapter-copy > p:last-child,
		.word-new,
		:global(.will-reveal) {
			transform: none !important;
			opacity: 1 !important;
			transition: none !important;
		}

		.manifesto-copy,
		.todo-card,
		.hero-title .line > span,
		.hero-lede,
		.hero-actions {
			transform: none !important;
			opacity: 1 !important;
			transition: none !important;
		}

		.word-old {
			transform: none !important;
			opacity: 0.2 !important;
			transition: none !important;
		}

		.todo-card li::after {
			transition: none;
		}
	}
</style>
