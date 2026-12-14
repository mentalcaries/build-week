<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>What is Build Week? — Build and ship together</title>
	<meta
		name="description"
		content="Discover Build Week: a week-long team competition for TripleTen students and graduates. Learn who can join, how it works, and the rules for building and shipping your MVP."
	/>
</svelte:head>

<section class="shell py-12 sm:py-16">
	<header class="max-w-[850px]">
		<p class="machine-label mb-4 text-accent">One week. Your team. Your ideas.</p>
		<h1 class="display-title text-ink">Build something.<br />Together.</h1>
		<p class="mt-6 max-w-[680px] text-lg leading-relaxed text-muted">
			Build Week is a week-long community competition for TripleTen students and graduates. Team up,
			get creative, and turn an idea into a working product you can ship.
		</p>
		<div class="mt-7 flex flex-wrap items-center gap-5">
			<a href={resolve('/(site)/register')} class="btn btn-primary">View the next event →</a>
			<a href={resolve('/(site)/rules')} class="text-action text-accent">Read the full rules</a>
		</div>
	</header>

	<div class="mt-12 grid gap-x-12 gap-y-8 border-t border-line pt-8 md:grid-cols-2">
		<section>
			<h2 class="font-display text-2xl font-semibold text-ink">What will we build?</h2>
			<p class="mt-3 leading-relaxed text-muted">
				We’ll provide a general theme or prompt. Your team decides what to make and how to bring it
				to life. Aim for a working MVP—a small, thoughtful product that does its job well.
			</p>
		</section>
		<section>
			<h2 class="font-display text-2xl font-semibold text-ink">Can we use AI?</h2>
			<p class="mt-3 leading-relaxed text-muted">
				Absolutely. Use AI and the tools you’re excited about. We want to see your creativity, your
				decisions, and something you understand and are proud to share.
			</p>
		</section>
		<section>
			<h2 class="font-display text-2xl font-semibold text-ink">Do I need a team?</h2>
			<p class="mt-3 leading-relaxed text-muted">
				Build with a team of two to four. Bring your teammates or register individually, and we’ll
				help place you on a team.
			</p>
		</section>
		<section>
			<h2 class="font-display text-2xl font-semibold text-ink">Who can join?</h2>
			<p class="mt-3 leading-relaxed text-muted">
				TripleTen Software Engineering and AI Software Engineering students and graduates in our
				community. Students must have completed Sprint 3 and understand basic HTML and CSS. Both
				programmes can team up.
			</p>
		</section>
	</div>

	<div class="mt-12 border-t border-line pt-8">
		<p class="machine-label mb-2 text-accent">after the build</p>
		<div class="grid gap-x-12 gap-y-8 md:grid-cols-2">
			<section>
				<h2 class="font-display text-2xl font-semibold text-ink">What happens at the end?</h2>
				<p class="mt-3 leading-relaxed text-muted">
					Submit your project and demo, and receive feedback from judges. There are first-place and
					Audience Choice awards, plus participation certificates for submitting teams. With your
					team’s permission, your project may also be featured on TripleTen’s community and social
					media pages.
				</p>
			</section>
			<section>
				<h2 class="font-display text-2xl font-semibold text-ink">
					Can we keep building afterwards?
				</h2>
				<p class="mt-3 leading-relaxed text-muted">
					Absolutely—we strongly encourage it. You keep ownership of what you build. Keep improving
					your project, try it with real users, and develop it into a product beyond the
					competition.
				</p>
			</section>
		</div>
	</div>
	<footer class="mt-10 border-t border-line pt-6">
		<p class="text-muted">Ready to build something you’re proud of?</p>
		<div class="mt-4 flex flex-wrap gap-5">
			<a href={resolve('/(site)/register')} class="text-action text-accent">
				Explore the next event →
			</a>
			<a href={resolve('/(site)/rules')} class="text-action">Full rules & judging criteria →</a>
		</div>
	</footer>
</section>
