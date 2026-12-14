<script lang="ts">
	import type { Certificate } from '#lib/types.js';
	import { certificateCopy, formatCertificateDate } from '#lib/results/results.js';

	let { certificate, print = false }: { certificate: Certificate; print?: boolean } = $props();

	const copy = $derived(certificateCopy(certificate.awardKind, certificate.joint));
	const eventName = $derived(certificate.eventName.split(' — ')[0] ?? certificate.eventName);
	const compactTeam = $derived(certificate.teamName.length > 18);
	const condensedTeam = $derived(certificate.teamName.length > 32);
	const tightTeam = $derived(certificate.teamName.length > 80);
	const compactProject = $derived(certificate.projectName.length > 40);
	const condensedProject = $derived(certificate.projectName.length > 64);
	const compactMembers = $derived(certificate.members.some((member) => member.length > 24));
	const compactAward = $derived(copy.awardLabel.length > 28);
	const issued = $derived(formatCertificateDate(certificate.issuedAt));
</script>

<div
	class="certificate-sheet"
	class:certificate-print={print}
	role="img"
	aria-label={`${copy.kicker} for ${certificate.teamName}, ${certificate.projectName}, ${copy.awardLabel}. Team members: ${certificate.members.join(', ')}. ${certificate.eventName}, ${certificate.eventDates}, issued ${issued}. Reference ${certificate.reference}.`}
>
	<div class="certificate-rail">
		<img class="certificate-cube" src="/brand/certificate-cube.png" alt="" />
		<div class="certificate-fade-top"></div>
		<div class="certificate-fade-bottom"></div>
		<div class="certificate-rail-content">
			<img class="certificate-logo" src="/brand/tripleten-logo.png" alt="" />
			<p class="certificate-brand">TRIPLETEN</p>
			<p class="certificate-rail-kicker">BUILD WEEK 2027</p>
			<div class="certificate-rail-rule"></div>
			<p class="certificate-prompt">>_</p>
			<p class="certificate-ref-label">REFERENCE</p>
			<p class="certificate-ref">{certificate.reference}</p>
		</div>
	</div>

	<span class="certificate-bracket" aria-hidden="true">}</span>
	<div class="certificate-dots" aria-hidden="true"></div>

	<div class="certificate-content">
		<p class="certificate-kicker">{copy.kicker}</p>

		<div class="certificate-team-block">
			<p class="certificate-label">TEAM</p>
			<p
				class="certificate-team"
				class:compact={compactTeam}
				class:condensed={condensedTeam}
				class:tight={tightTeam}
			>
				{certificate.teamName}
			</p>
		</div>

		<div class="certificate-project-block">
			<p class="certificate-label">PROJECT</p>
			<p
				class="certificate-project"
				class:compact={compactProject}
				class:condensed={condensedProject}
			>
				{certificate.projectName}
			</p>
		</div>

		<p class="certificate-award" class:outlined={copy.outlined} class:compact={compactAward}>
			{copy.awardLabel}
		</p>

		<div class="certificate-members-block">
			<p class="certificate-label">TEAM MEMBERS</p>
			<ul class="certificate-members" class:compact={compactMembers}>
				{#each certificate.members as member, index (member + index)}
					<li>
						<span>{String(index + 1).padStart(2, '0')}</span>
						{member}
					</li>
				{/each}
			</ul>
		</div>

		<p class="certificate-note">{copy.posterNote}</p>
	</div>

	<footer class="certificate-footer">
		<div>
			<span>EVENT</span>
			<strong>{eventName}</strong>
		</div>
		<div>
			<span>DATES</span>
			<strong>{certificate.eventDates}</strong>
		</div>
		<div>
			<span>ISSUED</span>
			<strong>{issued}</strong>
		</div>
	</footer>
</div>

<style>
	.certificate-sheet {
		--paper: #f7f4ee;
		--ink: #1c2430;
		--muted: #59616d;
		--rail: #0b1620;
		--rail-line: #33433b;
		--accent: #0b6b5f;
		--mint: #64fce2;
		container-type: inline-size;
		position: relative;
		width: 100%;
		aspect-ratio: 297 / 210;
		overflow: hidden;
		background: var(--paper);
		color: var(--ink);
	}

	.certificate-rail {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 26.25%;
		overflow: hidden;
		background: var(--rail);
	}

	.certificate-cube {
		position: absolute;
		top: 30.94%;
		left: -35%;
		width: 170%;
		height: 49.5%;
		object-fit: fill;
	}

	.certificate-fade-top {
		position: absolute;
		top: 30.94%;
		left: 0;
		width: 100%;
		height: 42.44%;
		background: linear-gradient(
			to bottom,
			rgb(11 22 32 / 0.92) 0%,
			rgb(11 22 32 / 0.6) 35%,
			rgb(11 22 32 / 0.2) 70%,
			rgb(11 22 32 / 0) 100%
		);
	}

	.certificate-fade-bottom {
		position: absolute;
		top: 72.5%;
		left: 0;
		width: 100%;
		height: 7.96%;
		background: linear-gradient(to bottom, rgb(11 22 32 / 0) 0%, var(--rail) 100%);
	}

	.certificate-rail-content {
		position: absolute;
		inset: 0;
		z-index: 2;
		color: var(--paper);
		font-family: var(--font-mono);
	}

	.certificate-logo {
		position: absolute;
		top: 4.86%;
		left: 3.125cqw;
		width: 8.75cqw;
		height: auto;
	}

	.certificate-brand {
		position: absolute;
		top: 14.85%;
		left: 3.125cqw;
		font-size: 1.375cqw;
		letter-spacing: 0.12em;
		line-height: 1.2;
	}

	.certificate-rail-kicker {
		position: absolute;
		top: 18.57%;
		left: 3.125cqw;
		color: #a9d8c9;
		font-size: 1.6875cqw;
		letter-spacing: 0.1em;
		line-height: 1.2;
	}

	.certificate-rail-rule {
		position: absolute;
		top: 21.66%;
		left: 3.125cqw;
		width: 18.75cqw;
		height: 0.125cqw;
		background: var(--rail-line);
	}

	.certificate-prompt {
		position: absolute;
		top: 25.2%;
		left: 3.125cqw;
		color: var(--mint);
		font-size: 8.75cqw;
		font-weight: 500;
		line-height: 1;
	}

	.certificate-ref-label {
		position: absolute;
		top: 88.42%;
		left: 3.125cqw;
		color: #8fb7a6;
		font-size: 1.0625cqw;
		letter-spacing: 0.12em;
	}

	.certificate-ref {
		position: absolute;
		top: 90.63%;
		left: 3.125cqw;
		font-size: 1.5cqw;
		line-height: 1.2;
	}

	.certificate-bracket {
		position: absolute;
		top: 14.15%;
		left: 68.75%;
		z-index: 0;
		color: var(--accent);
		font-family: var(--font-display);
		font-size: 33.75cqw;
		font-weight: 700;
		line-height: 1;
		opacity: 0.05;
		pointer-events: none;
	}

	.certificate-dots {
		position: absolute;
		top: 70.73%;
		left: 73.75%;
		z-index: 0;
		width: 4.5cqw;
		height: 12.75cqw;
		background-image: radial-gradient(
			circle,
			rgb(11 107 95 / 0.25) 0.1875cqw,
			transparent 0.1875cqw
		);
		background-position: -0.5cqw -0.5cqw;
		background-size: 1.375cqw 1.375cqw;
		pointer-events: none;
	}

	.certificate-content {
		position: absolute;
		top: 6.63%;
		bottom: 16%;
		left: 30%;
		z-index: 1;
		display: flex;
		width: 63.75%;
		flex-direction: column;
	}

	.certificate-kicker {
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 1.5cqw;
		letter-spacing: 0.12em;
		line-height: 1.3;
		text-transform: uppercase;
	}

	.certificate-team-block {
		margin-top: 8.6875cqw;
	}

	.certificate-label {
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 1.875cqw;
		letter-spacing: 0.1em;
		line-height: 1.2;
		text-transform: uppercase;
	}

	.certificate-team {
		margin-top: 0.25cqw;
		overflow-wrap: anywhere;
		color: var(--ink);
		font-family: var(--font-display);
		font-size: 6cqw;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 0.95;
	}

	.certificate-team.compact {
		font-size: 5cqw;
	}

	.certificate-team.condensed {
		font-size: 4cqw;
	}

	.certificate-team.tight {
		font-size: 2.5cqw;
	}

	.certificate-project-block {
		margin-top: 7.125cqw;
	}

	.certificate-project {
		margin-top: 0.125cqw;
		overflow-wrap: anywhere;
		color: var(--ink);
		font-family: var(--font-display);
		font-size: 2.875cqw;
		font-weight: 600;
		line-height: 1.15;
	}

	.certificate-project.compact {
		font-size: 2.375cqw;
	}

	.certificate-project.condensed {
		font-size: 1.875cqw;
	}

	.certificate-award {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		margin-top: 2.25cqw;
		padding: 0.9cqw 1.6875cqw;
		min-height: 5.75cqw;
		background: var(--accent);
		color: var(--paper);
		font-family: var(--font-mono);
		font-size: 2cqw;
		font-weight: 500;
		letter-spacing: 0.06em;
		line-height: 1.2;
		text-transform: uppercase;
		white-space: nowrap;
	}

	.certificate-award.compact {
		font-size: 1.75cqw;
	}

	.certificate-award.outlined {
		border: 0.125cqw solid var(--accent);
		background: transparent;
		color: var(--accent);
	}

	.certificate-members-block {
		min-height: 9.0625cqw;
		margin-top: 2.875cqw;
	}

	.certificate-members {
		display: grid;
		grid-template-columns: 28.125cqw minmax(0, 1fr);
		row-gap: 0.8cqw;
		margin-top: 0.25cqw;
		padding: 0;
		list-style: none;
	}

	.certificate-members li {
		display: flex;
		min-width: 0;
		overflow-wrap: anywhere;
		color: var(--ink);
		font-family: var(--font-mono);
		font-size: 1.625cqw;
		line-height: 1.35;
	}

	.certificate-members.compact li {
		font-size: 1.25cqw;
	}

	.certificate-members li span {
		flex: 0 0 2.5cqw;
		padding-top: 0.15cqw;
		color: var(--accent);
		font-size: 0.9375cqw;
	}

	.certificate-note {
		margin-top: 0;
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 1.125cqw;
		letter-spacing: 0.02em;
	}

	.certificate-footer {
		position: absolute;
		right: 4.375%;
		bottom: 3.625%;
		left: 30%;
		z-index: 1;
		display: grid;
		grid-template-columns: 26.25cqw 25.25cqw 14.125cqw;
		border-top: 0.125cqw solid #d5cec1;
		padding-top: 1.5cqw;
		font-family: var(--font-mono);
	}

	.certificate-footer span {
		display: block;
		color: var(--muted);
		font-size: 1cqw;
		letter-spacing: 0.1em;
		line-height: 1.2;
	}

	.certificate-footer strong {
		display: block;
		margin-top: 0.3cqw;
		overflow-wrap: anywhere;
		color: var(--ink);
		font-size: 1.25cqw;
		font-weight: 500;
		line-height: 1.25;
	}

	.certificate-print {
		width: 297mm;
		height: 210mm;
		aspect-ratio: auto;
		box-shadow: none;
	}
</style>
