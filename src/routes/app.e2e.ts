import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function signInAsOrganiser(page: Page) {
	await page.goto('/admin/login');
	await page.getByRole('button', { name: 'Continue', exact: true }).click();
	await expect(page.getByRole('heading', { name: /Confirm your email/i })).toBeVisible();
	await page.getByRole('button', { name: /Continue to dashboard/i }).click();
	await expect(page.getByRole('heading', { name: /event\.config/i })).toBeVisible();
}

async function completeJudgeReviewAndRelease(page: Page) {
	await signInAsOrganiser(page);
	await page.goto('/judge/access');
	await page.locator('#judge-email').fill('judge@example.com');
	await page.getByRole('button', { name: /Request my judge link/i }).click();
	await page.getByRole('link', { name: /Open invitation/i }).click();
	await page.getByRole('button', { name: /Accept and start reviewing/i }).click();
	await page.getByRole('link', { name: /Start review/i }).click();

	await page.locator('#score-creativity').fill('20');
	await page.locator('#score-functionality').fill('20');
	await page.locator('#score-engineering').fill('20');
	await page.locator('#score-uiUx').fill('10');
	await page.locator('#score-frontendDeployment').fill('10');
	await page.locator('#score-backendDeployment').fill('10');
	await page.locator('#slop-penalty').fill('0');
	await page.getByRole('button', { name: /Review final score/i }).click();
	await page.locator('#feedback-strengths').fill('Clear product.');
	await page.locator('#feedback-improvements').fill('Add tests.');
	await page.locator('#feedback-overall').fill('Good work.');
	await page.getByRole('button', { name: /Review final score/i }).click();
	await page.getByRole('checkbox').check();
	await page.getByRole('button', { name: /Confirm final review/i }).click();
	await expect(page.getByRole('heading', { name: /Review queue/i })).toBeVisible();

	await page.goto('/admin/judging');
	await page.getByRole('button', { name: /Review & approve/i }).click();
	await page.getByRole('button', { name: /Approve results/i }).click();
	await expect(page.getByText('Results approved').first()).toBeVisible();
}

test('previews public event states and persists the selected theme', async ({ page }) => {
	await page.goto('/register');

	await expect(page.getByRole('heading', { name: /ONE WEEK\. PLAN\. BUILD\./i })).toBeVisible();
	await page
		.getByRole('banner')
		.getByRole('button', { name: /Switch to light mode/i })
		.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

	await page.getByRole('button', { name: /Preview state/i }).click();
	await page.getByRole('button', { name: 'Build in progress' }).click();
	await expect(page.getByRole('heading', { name: /HACK WEEK IS IN PROGRESS/i })).toBeVisible();
	await expect(page.getByText(/new registrations are closed/i)).toBeVisible();
	await expect(page.locator('.code-panel')).toHaveCount(0);
});

test('centers each countdown value over its label on desktop and mobile', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2026-12-16T20:00:00Z'));
	await page.goto('/register');
	await page.getByRole('button', { name: /Preview state/i }).click();
	await page.getByRole('button', { name: 'Upcoming event', exact: true }).click();

	const countdown = page.locator('[aria-label="Countdown to the next build"]');
	const values = countdown.getByText(/^\d+$/);
	const labels = ['Days', 'Hours', 'Minutes', 'Seconds'];
	await expect(values).toHaveCount(labels.length);
	await page.evaluate(() => document.fonts.ready);

	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 320, height: 740 }
	]) {
		await page.setViewportSize(viewport);
		for (const [index, label] of labels.entries()) {
			const [valueCenter, labelCenter] = await Promise.all(
				[values.nth(index), countdown.getByText(label, { exact: true })].map((element) =>
					element.evaluate((node) => {
						const { x, width } = node.getBoundingClientRect();
						return x + width / 2;
					})
				)
			);
			expect(Math.abs(valueCenter - labelCenter), label).toBeLessThanOrEqual(1);
		}
	}
});

test('renders the animated homepage and routes the register CTA to the event page', async ({
	page
}) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: /ENGINEER,\s*NOT VIBE\s*CODER/i })).toBeVisible();
	await expect(page.getByText(/A YouTube tutorial is not building/i)).toBeVisible();
	await expect(page.locator('.marquee')).toHaveCount(0);

	await page
		.getByRole('link', { name: /REGISTER/i })
		.first()
		.click();
	await expect(page).toHaveURL(/\/register$/);
	await expect(page.getByRole('heading', { name: /ONE WEEK/i })).toBeVisible();

	await page.goto('/');
	await page.locator('.manifesto-stage').scrollIntoViewIfNeeded();
	await page.evaluate(() => window.scrollBy(0, 1200));
	await expect(page.getByRole('heading', { name: /DON’T BUILD/i })).toBeVisible();

	const top = await page
		.locator('.standards-stage')
		.evaluate((element) => (element as HTMLElement).offsetTop);
	await page.evaluate((y) => window.scrollTo(0, y), top);
	await page.evaluate(() => window.scrollBy(0, window.innerHeight * 1.15));
	await expect(page.locator('.chapter-2')).toHaveClass(/active/);
	await expect(page.getByRole('heading', { name: /SHIP SOMETHING/i })).toBeVisible();
	await page.evaluate(() => window.scrollBy(0, window.innerHeight * 1.5));
	await expect(page.locator('.chapter-3')).toHaveClass(/active/);
	await expect(page.getByRole('heading', { name: /FINISHED/i })).toBeVisible();
});

test('keeps every stacked standard readable on small and short viewports', async ({ page }) => {
	for (const viewport of [
		{ width: 390, height: 844 },
		{ width: 1280, height: 600 }
	]) {
		await page.setViewportSize(viewport);
		await page.goto('/');
		for (const chapter of ['chapter-1', 'chapter-2', 'chapter-3']) {
			const body = page.locator(`.${chapter} .chapter-copy > p:last-child`);
			await body.scrollIntoViewIfNeeded();
			await expect
				.poll(() => body.evaluate((element) => getComputedStyle(element).opacity))
				.toBe('1');
			await expect(page.locator(`.${chapter} h2`)).toBeVisible();
		}
	}
});

test('animates the terminal cursor in the primary screen title', async ({ page }) => {
	await page.goto('/register');

	const cursor = page.locator('#landing-title .terminal-cursor');
	await expect(cursor).toHaveCount(1);
	await expect(cursor).toHaveAttribute('aria-hidden', 'true');
	await expect
		.poll(() => cursor.evaluate((element) => getComputedStyle(element).animationName))
		.toBe('terminal-cursor-blink');

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect
		.poll(() => cursor.evaluate((element) => getComputedStyle(element).animationName))
		.toBe('none');
	await expect
		.poll(() => cursor.evaluate((element) => getComputedStyle(element).opacity))
		.toBe('1');
});

test('types code continuously on the open landing page', async ({ page }) => {
	await page.goto('/register');

	const panel = page.locator('.code-panel');
	await expect(panel).toHaveCount(1);
	await expect(panel).toHaveAttribute('aria-hidden', 'true');
	await expect(panel.locator('a, button, input, select, textarea, [tabindex]')).toHaveCount(0);

	const viewport = panel.locator('.code-viewport');
	const firstText = await viewport.innerText();
	await expect
		.poll(async () => (await viewport.innerText()) !== firstText, { timeout: 6000 })
		.toBe(true);

	await expect
		.poll(() => panel.locator('.file').innerText(), { timeout: 12000 })
		.toMatch(/team\.spec\.ts/i);

	await expect
		.poll(
			async () => {
				const line = panel.locator('.code-line code').filter({ hasText: 'const team' }).first();
				if ((await line.count()) === 0) return false;
				return (await line.textContent())?.startsWith('  const team') ?? false;
			},
			{ timeout: 12000 }
		)
		.toBe(true);

	const box = await panel.boundingBox();
	expect(box?.height ?? 0).toBeGreaterThan(240);

	await page.setViewportSize({ width: 390, height: 844 });
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(panel.locator('.caret')).toHaveCount(0);
	await expect(panel).toContainText('export async function run');
	const staticText = await viewport.innerText();
	await page.waitForTimeout(700);
	expect(await viewport.innerText()).toBe(staticText);
});

test('registers a solo builder with client-side validation', async ({ page }) => {
	await page.goto('/register');

	await page.getByRole('button', { name: /^Register$/i }).click();
	await expect(page.getByText('Enter your name.')).toBeVisible();
	await expect(page.getByText('Enter a valid email address.')).toBeVisible();

	await page.locator('#registration-name').fill('Ada Lovelace');
	await page.locator('#registration-email').fill('ada.e2e@example.com');
	await page.getByRole('button', { name: /^Register$/i }).click();

	await expect(page.getByRole('heading', { name: /You’re registered/i })).toBeVisible();
	await expect(page.getByText(/Solo entry received/i)).toBeVisible();
});

test('registers a captain and multiple teammates in one submission', async ({ page }) => {
	await page.goto('/register/team');

	await page.locator('#team-name').fill('E2E Crew');
	await page.locator('#captain-name').fill('Katherine Johnson');
	await page.locator('#captain-email').fill('katherine.e2e@example.com');

	await page.getByRole('button', { name: /Add teammate/i }).click();
	await page.locator('input[id^="member-name-"]').fill('Dorothy Vaughan');
	await page.locator('input[id^="member-email-"]').fill('dorothy.e2e@example.com');
	await page.getByRole('button', { name: /^Register whole team$/i }).click();

	await expect(page.getByRole('heading', { name: /E2E Crew/i })).toBeVisible();
	await expect(page.getByRole('main')).toContainText('2 people are registered');
});

test('allows four team members and explains the limit on the next add', async ({ page }) => {
	await page.goto('/register/team');

	await page.locator('#team-name').fill('Four Crew');
	await page.locator('#captain-name').fill('Captain Four');
	await page.locator('#captain-email').fill('captain.four.e2e@example.com');

	for (let index = 0; index < 3; index += 1) {
		await page.getByRole('button', { name: /Add teammate/i }).click();
	}
	await expect(page.locator('input[id^="member-name-"]')).toHaveCount(3);

	await page.getByRole('button', { name: /Add teammate/i }).click();
	await expect(page.getByText('Teams can have at most four members.')).toBeVisible();
	await expect(page.locator('input[id^="member-name-"]')).toHaveCount(3);
});

test('protects the organiser console and manages registrations', async ({ page }) => {
	await page.goto('/admin/event');
	await expect(page).toHaveURL(/\/admin\/login$/);

	await signInAsOrganiser(page);

	await page.getByRole('button', { name: /Close registration/i }).click();
	await expect(page.getByRole('heading', { name: /Close registration\?/i })).toBeVisible();
	await page.getByRole('button', { name: /Confirm close/i }).click();
	await expect(page.getByText(/Registration closed\. Existing registrations/i)).toBeVisible();

	await page.getByRole('button', { name: /Reopen registration/i }).click();
	await expect(page.getByRole('heading', { name: /Reopen registration\?/i })).toBeVisible();
	await page.getByRole('button', { name: /^Cancel$/i }).click();
	await expect(page.getByRole('button', { name: /Reopen registration/i })).toBeVisible();

	await page.getByRole('button', { name: /Reopen registration/i }).click();
	await page.getByRole('button', { name: /Confirm reopen/i }).click();
	await expect(page.getByText(/Registration reopened/i)).toBeVisible();

	await page.getByRole('link', { name: /Registrants/i }).click();
	await expect(page.getByRole('heading', { name: /people\.list/i })).toBeVisible();
	await page.getByPlaceholder(/Search name, email or team/i).fill('Idris Bello');
	await page.getByRole('button', { name: /Assign team/i }).click();
	await page.locator('#assigned-team').selectOption('team-byte-me');
	await page.getByRole('button', { name: /Assign to team/i }).click();
	await expect(page.getByText(/Idris Bello assigned to Byte Me/i)).toBeVisible();
});

test('filters solo builders from the team screen shortcut', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.goto('/admin/registrants?filter=solo');

	await expect(page.getByRole('button', { name: 'Team matching' })).toHaveClass(/text-accent/);
	await expect(page.getByRole('main')).toContainText('Idris Bello');
});

test('opens passwordless access and submits one final project', async ({ page }) => {
	await page.goto('/access');
	await page.locator('#access-email').fill('maya@example.com');
	await page.getByRole('button', { name: /Get submission link/i }).click();
	await expect(page.getByRole('heading', { name: /Team access/i })).toBeVisible();

	await page.getByRole('link', { name: /Open submission link/i }).click();
	await expect(page.getByRole('heading', { name: /You’re on the team/i })).toBeVisible();
	await page.getByRole('button', { name: /Accept link and open submission/i }).click();
	await expect(page.getByRole('heading', { name: /SHOW YOUR WORK/i })).toBeVisible();

	await page.locator('#project-name').fill('Build Week Demo');
	await page.locator('#app-url').fill('https://build-week-demo.example.com');
	await page.locator('#repo-0').fill('https://github.com/example/build-week');
	await page
		.locator('#about')
		.fill('A community event platform with registration and submissions.');
	await page
		.locator('#challenge')
		.fill('We solved a difficult team access flow using private links.');
	await page.locator('#video-url').fill('https://youtube.com/watch?v=example');
	await page.getByRole('button', { name: /Submit project for Byte Me/i }).click();

	await expect(page.getByRole('heading', { name: /Confirm final submission/i })).toBeVisible();
	await page.getByRole('button', { name: /Confirm final submission/i }).click();
	await expect(page.getByRole('heading', { name: /Project submitted/i })).toBeVisible();
	await expect(page.getByRole('main')).toContainText('No further edits are allowed');

	await page.reload();
	await expect(page.getByRole('heading', { name: /Project submitted/i })).toBeVisible();
});

test('renders the canonical competition rules and versioned link', async ({ page }) => {
	await page.goto('/rules');
	await expect(page.getByRole('heading', { name: 'Competition rules' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Team formation' })).toBeVisible();
	await expect(page.getByText('Frontend-only projects have a maximum')).toBeVisible();

	await page.goto('/rules/v/1.0');
	await expect(page.getByRole('heading', { name: 'Competition rules' })).toBeVisible();
});

test('explains the roster deadline and hides team changes after kickoff', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2027-01-12T17:00:00Z'));
	await signInAsOrganiser(page);
	await page.goto('/admin/teams/team-orbit');
	await expect(page.getByText(/Rosters closed 24 hours before kickoff/)).toBeVisible();
	await expect(page.getByRole('button', { name: /Add to team/i })).toHaveCount(0);
});

test('allows an organiser to add to a self-organised team directly', async ({ page }) => {
	await page.clock.setFixedTime(new Date('2027-01-01T17:00:00Z'));
	await signInAsOrganiser(page);
	await page.goto('/admin/teams/team-orbit');

	await expect(page.getByRole('button', { name: /Record permission/i })).toHaveCount(0);
	await expect(page.getByText('change.log', { exact: true })).toHaveCount(0);

	await page.locator('#solo-select').selectOption('reg-idris');
	await page.getByRole('button', { name: /Add to team/i }).click();
	await expect(page.getByText(/Idris Bello assigned to Orbit/i)).toBeVisible();
	await expect(page.getByText('Idris Bello', { exact: true })).toBeVisible();
});

test('switches event workspaces and keeps a historical participant record', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.goto('/admin/events');
	await expect(page.getByRole('heading', { name: 'events' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Build Week — Winter Build 2026' })).toBeVisible();

	const winter = page.getByRole('article').filter({ hasText: 'Build Week — Winter Build 2026' });
	await winter.getByRole('link', { name: /View archive/i }).click();
	await expect(page.getByText('Read-only archive')).toBeVisible();
	await expect(page.getByText('Lumen', { exact: true }).first()).toBeVisible();
	await expect(page.getByText('106.50', { exact: true })).toBeVisible();

	await page.goto('/admin/participants');
	await expect(page.getByText('Maya Okonkwo')).toBeVisible();
	const maya = page.locator('details').filter({ hasText: 'Maya Okonkwo' });
	await maya.locator('summary').click();
	await expect(maya.getByText('Build Week — Winter Build 2026').first()).toBeVisible();
	await expect(maya.getByText('Pocket Garden').first()).toBeVisible();

	await page.goto('/winners');
	await expect(page.getByRole('heading', { name: 'Past winners' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Build Week — Winter Build 2026' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Pocket Garden' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Civic Signal' })).toBeVisible();
});

test('migrates legacy single-event data into the event workspace', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => {
		localStorage.setItem(
			'build-week-prototype-v2',
			JSON.stringify({
				event: {
					name: 'Legacy Build Week',
					lifecycle: 'upcoming',
					registrationState: 'open',
					buildStart: '2027-02-01T17:00',
					buildEnd: '2027-02-08T17:00',
					timezone: 'UTC',
					submissionsOpen: true,
					rulesVersion: '1.0'
				}
			})
		);
	});
	await page.reload();
	await signInAsOrganiser(page);
	await page.goto('/admin/events');
	await expect(page.getByRole('heading', { name: 'Legacy Build Week' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Build Week — Winter Build 2026' })).toBeVisible();
});

test('creates a new event with isolated teams and judging', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.goto('/admin/events');
	await page.getByRole('button', { name: /New event/i }).click();
	await page.locator('#new-event-name').fill('Build Week — Spring 2028');
	await page.locator('#new-event-start').fill('2028-04-03T17:00');
	await page.locator('#new-event-end').fill('2028-04-10T17:00');
	await page.getByRole('button', { name: /Create event/i }).click();
	await expect(page.getByText(/Spring 2028 created/i)).toBeVisible();

	await page.goto('/admin/teams');
	await expect(page.getByText(/No teams match this search/i)).toBeVisible();
	await page.goto('/admin/judging');
	await expect(page.getByText(/Submissions and active judges are both required/i)).toBeVisible();
});

test('records a templated email without claiming delivery', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.goto('/admin/messages');

	await page.locator('#email-template').selectOption('template-registration');
	await page.getByRole('button', { name: /Review and record/i }).click();
	await expect(page.getByRole('heading', { name: /Record this email/i })).toBeVisible();
	await page.getByRole('button', { name: /Record send/i }).click();

	await expect(page.getByText(/Email recorded for All registered participants/i)).toBeVisible();
	await expect(page.getByText('RECORDED / NOT DELIVERED').first()).toBeVisible();
	await expect(
		page.getByText(/Registration confirmation · All registered participants/)
	).toBeVisible();
});

test('completes the independent judge review and releases team feedback', async ({ page }) => {
	await signInAsOrganiser(page);

	await page.goto('/judge/access');
	await page.locator('#judge-email').fill('judge@example.com');
	await page.getByRole('button', { name: /Request my judge link/i }).click();
	await page.getByRole('link', { name: /Open invitation/i }).click();
	await page.getByRole('button', { name: /Accept and start reviewing/i }).click();
	await expect(page.getByRole('heading', { name: /Review queue/i })).toBeVisible();
	await page.getByRole('link', { name: /Start review/i }).click();

	await expect(page.locator('#score-creativity')).toHaveValue('');
	await page.locator('#score-creativity').click();
	await page.locator('#score-creativity').pressSequentially('15');
	await expect(page.locator('#score-creativity')).toHaveValue('15');

	await page.getByRole('button', { name: /Review final score/i }).click();
	await expect(page.locator('#score-functionality')).toBeFocused();
	await expect(page.locator('#score-functionality')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#score-functionality')).toHaveAttribute(
		'aria-describedby',
		'score-functionality-error'
	);
	await expect(page.locator('#score-functionality-error')).toHaveText(
		'Enter a score from 0 to 30.'
	);
	await expect(page.getByRole('heading', { name: /Submit final review/i })).toHaveCount(0);

	await page.locator('#score-creativity').fill('150');
	await expect(page.locator('#score-creativity')).toHaveValue('150');
	await expect(page.locator('#score-creativity')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#score-creativity')).toHaveAttribute(
		'aria-describedby',
		'score-creativity-error'
	);
	await expect(page.locator('#score-creativity-error')).toHaveText(
		'Enter a whole number from 0 to 30.'
	);
	await expect(page.getByText('provisional', { exact: true })).toBeVisible();

	await page.locator('#score-creativity').fill('24');
	await expect(page.locator('#score-creativity')).not.toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#score-creativity-error')).toHaveCount(0);
	await page.locator('#score-functionality').fill('25');
	await page.locator('#score-engineering').fill('21');
	await page.locator('#score-uiUx').fill('12');
	await page.locator('#score-frontendDeployment').fill('9');
	await page.locator('#score-backendDeployment').fill('6');
	await page.locator('#slop-penalty').fill('-5');
	await expect(page.getByText('Enter a deduction from 0 to 10.')).toBeVisible();
	await expect(page.locator('#slop-penalty')).toHaveAttribute(
		'aria-describedby',
		'slop-penalty-help slop-penalty-error'
	);
	await expect(page.getByText('provisional', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: /Review final score/i }).click();
	await expect(page.locator('#slop-penalty')).toBeFocused();
	await expect(page.getByRole('heading', { name: /Submit final review/i })).toHaveCount(0);
	await page.locator('#slop-penalty').fill('');
	await page.locator('#slop-penalty').click();
	await page.locator('#slop-penalty').pressSequentially('1e');
	await expect(page.getByText('Enter a deduction from 0 to 10.')).toBeVisible();
	await page.locator('#slop-penalty').fill('99');
	await expect(page.getByText('Enter a deduction from 0 to 10.')).toBeVisible();
	await page.locator('#slop-penalty').fill('2');
	await expect(page.getByText('Enter a deduction from 0 to 10.')).toHaveCount(0);
	await expect(page.getByText('provisional', { exact: true })).toHaveCount(0);

	await page.getByRole('button', { name: /Review final score/i }).click();
	await expect(page.locator('#feedback-strengths')).toBeFocused();
	await expect(page.locator('#feedback-strengths')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#feedback-strengths')).toHaveAttribute(
		'aria-describedby',
		'feedback-strengths-error'
	);
	await expect(page.getByText('Share at least one strength.')).toBeVisible();
	await expect(page.getByRole('heading', { name: /Submit final review/i })).toHaveCount(0);

	await page.locator('#feedback-strengths').fill('A thoughtful and complete project.');
	await expect(page.getByText('Share at least one strength.')).toHaveCount(0);
	await expect(page.locator('#feedback-strengths')).not.toHaveAttribute('aria-invalid', 'true');
	await page.locator('#feedback-improvements').fill('Add more automated tests.');
	await expect(page.getByText('Share at least one improvement.')).toHaveCount(0);
	await expect(page.locator('#feedback-improvements')).not.toHaveAttribute('aria-invalid', 'true');
	await page.locator('#feedback-overall').fill('Strong work overall.');
	await page.getByRole('button', { name: /Review final score/i }).click();
	await page.getByRole('checkbox').check();
	await page.getByRole('button', { name: /Confirm final review/i }).click();
	await expect(page.getByRole('heading', { name: /Review queue/i })).toBeVisible();

	await page.goto('/admin/judging');
	await expect(page.getByRole('button', { name: /Review & approve/i })).toBeEnabled();
	await page.getByRole('button', { name: /Review & approve/i }).click();
	await page.getByRole('button', { name: /Approve results/i }).click();
	await expect(page.getByText('Results approved').first()).toBeVisible();

	await page.goto('/access');
	await page.locator('#access-email').fill('tomas@example.com');
	await page.getByRole('button', { name: /Get submission link/i }).click();
	await page.getByRole('link', { name: /Open submission link/i }).click();
	await page.getByRole('button', { name: /Accept link and open submission/i }).click();
	await page.goto('/results');
	await expect(page.getByRole('heading', { name: /Your results/i })).toBeVisible();
	await expect(page.getByText('Final average')).toBeVisible();
	await expect(page.getByText(/A thoughtful and complete project/i)).toBeVisible();
});

test('blocks direct whole-team registration while registration is closed', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.getByRole('button', { name: /Close registration/i }).click();
	await page.getByRole('button', { name: /Confirm close/i }).click();

	await page.goto('/register/team');
	await expect(page.getByRole('heading', { name: /Registration is closed/i })).toBeVisible();
	await expect(page.locator('#team-name')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /^Register whole team$/i })).toHaveCount(0);
});

test('syncs a registration closure into another open tab', async ({ page, context }) => {
	await page.goto('/register/team');
	await expect(page.locator('#team-name')).toBeVisible();

	const adminPage = await context.newPage();
	await signInAsOrganiser(adminPage);
	await adminPage.getByRole('button', { name: /Close registration/i }).click();
	await adminPage.getByRole('button', { name: /Confirm close/i }).click();

	await expect(page.getByRole('heading', { name: /Registration is closed/i })).toBeVisible();
	await expect(page.locator('#team-name')).toHaveCount(0);
	await adminPage.close();
});

test('scopes access and submission to a newly registered team', async ({ page }) => {
	await page.goto('/register/team');
	await page.locator('#team-name').fill('Scoped Crew');
	await page.locator('#captain-name').fill('Captain Scope');
	await page.locator('#captain-email').fill('captain.scope@example.com');
	await page.getByRole('button', { name: /Add teammate/i }).click();
	await page.locator('input[id^="member-name-"]').fill('Scoped Teammate');
	await page.locator('input[id^="member-email-"]').fill('teammate.scope@example.com');
	await page.getByRole('button', { name: /^Register whole team$/i }).click();
	await expect(page.getByRole('heading', { name: /Scoped Crew/i })).toBeVisible();

	await page.getByRole('link', { name: /Request submission link/i }).click();
	await page.locator('#access-email').fill('captain.scope@example.com');
	await page.getByRole('button', { name: /Get submission link/i }).click();
	await expect(page.getByText(/Scoped Crew/i)).toBeVisible();
	await page.getByRole('link', { name: /Open submission link/i }).click();
	await expect(page.getByRole('heading', { name: /You’re on the team/i })).toBeVisible();
	await expect(page.getByRole('main')).toContainText('Scoped Crew');
	await page.getByRole('button', { name: /Accept link and open submission/i }).click();
	await expect(page.getByRole('complementary')).toContainText('Scoped Crew');
	await expect(page.getByRole('complementary')).toContainText('Captain Scope');

	await page.locator('#project-name').fill('Scoped Project');
	await page.locator('#app-url').fill('https://scoped.example.com');
	await page.locator('#repo-0').fill('https://github.com/example/scoped');
	await page.locator('#about').fill('A scoped team project.');
	await page.locator('#challenge').fill('We kept each submission tied to its verified team.');
	await page.locator('#video-url').fill('https://youtube.com/watch?v=scoped');
	await page.getByRole('button', { name: /Submit project for Scoped Crew/i }).click();
	await page.getByRole('button', { name: /Confirm final submission/i }).click();
	await expect(page.getByRole('heading', { name: /Project submitted/i })).toBeVisible();
});

test('pins an open submission confirmation to its original team across tabs', async ({
	page,
	context
}) => {
	await page.goto('/access');
	await page.locator('#access-email').fill('maya@example.com');
	await page.getByRole('button', { name: /Get submission link/i }).click();
	await page.getByRole('link', { name: /Open submission link/i }).click();
	await page.getByRole('button', { name: /Accept link and open submission/i }).click();

	await page.locator('#project-name').fill('Byte Me Project');
	await page.locator('#app-url').fill('https://byte-me.example.com');
	await page.locator('#repo-0').fill('https://github.com/example/byte-me');
	await page.locator('#about').fill('Byte Me’s project.');
	await page.locator('#challenge').fill('We kept the submission tied to our team.');
	await page.locator('#video-url').fill('https://youtube.com/watch?v=byte-me');
	await page.getByRole('button', { name: /Submit project for Byte Me/i }).click();
	await expect(page.getByRole('heading', { name: /Confirm final submission/i })).toBeVisible();

	const otherTeamPage = await context.newPage();
	await otherTeamPage.goto('/access');
	await otherTeamPage.locator('#access-email').fill('tomas@example.com');
	await otherTeamPage.getByRole('button', { name: /Get submission link/i }).click();
	await otherTeamPage.getByRole('link', { name: /Open submission link/i }).click();
	await otherTeamPage.getByRole('button', { name: /Accept link and open submission/i }).click();
	await expect(otherTeamPage.getByRole('complementary')).toContainText('Null Pointer');

	await expect(page.getByText(/Submit for Byte Me as Maya Okonkwo/i)).toBeVisible();
	await page.getByRole('button', { name: /Confirm final submission/i }).click();
	await expect(page.getByRole('heading', { name: /Project submitted/i })).toBeVisible();

	type StoredPrototype = {
		activeEventId: string;
		events: Array<{
			id: string;
			submissions: Array<{ teamId: string; submittedBy: string }>;
		}>;
	};
	const stored = await page.evaluate<StoredPrototype>(() => {
		const raw = localStorage.getItem('build-week-prototype-v2');
		return raw ? (JSON.parse(raw) as StoredPrototype) : { activeEventId: '', events: [] };
	});
	const active = stored.events.find((entry) => entry.id === stored.activeEventId);
	expect(active?.submissions).toHaveLength(2);
	expect(active?.submissions.find((entry) => entry.teamId === 'team-byte-me')).toMatchObject({
		teamId: 'team-byte-me',
		submittedBy: 'Maya Okonkwo'
	});
	expect(active?.submissions.find((entry) => entry.teamId === 'team-null-pointer')).toMatchObject({
		teamId: 'team-null-pointer',
		submittedBy: 'Tomás Rivera'
	});

	await otherTeamPage.reload();
	await expect(otherTeamPage.getByRole('complementary')).toContainText('Null Pointer');
	await expect(otherTeamPage.getByRole('main')).toContainText('Tomás Rivera');
	await expect(otherTeamPage.getByRole('main')).not.toContainText('Maya Okonkwo');
	await otherTeamPage.close();
});

test('keeps public and admin typography monospaced while reviewer content is readable sans', async ({
	page
}) => {
	await page.goto('/register');
	await expect
		.poll(() => page.locator('body').evaluate((element) => getComputedStyle(element).fontFamily))
		.toContain('IBM Plex Mono');
	await expect
		.poll(() =>
			page
				.getByRole('heading', { name: /ONE WEEK/i })
				.evaluate((element) => getComputedStyle(element).fontFamily)
		)
		.toContain('Chakra Petch');

	await signInAsOrganiser(page);
	await expect
		.poll(() => page.locator('body').evaluate((element) => getComputedStyle(element).fontFamily))
		.toContain('IBM Plex Mono');

	await page.goto('/judge/access');
	await expect
		.poll(() =>
			page.locator('main.judge-ui').evaluate((element) => getComputedStyle(element).fontFamily)
		)
		.toContain('IBM Plex Sans');
	await expect
		.poll(() =>
			page
				.getByRole('heading', { name: /Review the work/i })
				.evaluate((element) => getComputedStyle(element).fontFamily)
		)
		.toContain('Bricolage Grotesque Variable');
});

test('keeps the public and submission layouts within a mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.goto('/register');
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.goto('/rules');
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.goto('/access');
	await page.locator('#access-email').fill('maya@example.com');
	await page.getByRole('button', { name: /Get submission link/i }).click();
	await page.getByRole('link', { name: /Open submission link/i }).click();
	await page.getByRole('button', { name: /Accept link and open submission/i }).click();
	await expect(page.locator('#app-url')).toBeVisible();
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);
});

test('keeps the organiser pages within a mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await signInAsOrganiser(page);

	for (const path of [
		'/admin/events',
		'/admin/events/event-winter-2026',
		'/admin/event',
		'/admin/registrants',
		'/admin/teams',
		'/admin/teams/team-byte-me',
		'/admin/participants',
		'/admin/messages',
		'/admin/judging'
	]) {
		await page.goto(path);
		await expect
			.poll(() =>
				page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
			)
			.toBe(true);
	}
});

test('keeps the judge review pages within a mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/judge/access');
	await page.locator('#judge-email').fill('judge@example.com');
	await page.getByRole('button', { name: /Request my judge link/i }).click();
	await page.getByRole('link', { name: /Open invitation/i }).click();
	await page.getByRole('button', { name: /Accept and start reviewing/i }).click();
	await expect(page.getByRole('heading', { name: /Review queue/i })).toBeVisible();
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.getByRole('link', { name: /Start review/i }).click();
	await expect(page.locator('#score-creativity')).toBeVisible();
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);
});

test('shares a reusable private team results link with combined feedback', async ({ page }) => {
	await completeJudgeReviewAndRelease(page);

	const href = await page
		.getByRole('link', { name: /Open results link for Null Pointer/i })
		.getAttribute('href');
	await page.goto(href ?? '/results');
	await expect(page.getByRole('heading', { name: /Your results/i })).toBeVisible();
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
		'content',
		'noindex,nofollow,noarchive'
	);
	await expect(page.getByText('Normalised score')).toBeVisible();
	await expect(page.getByText('81.67 / 100')).toBeVisible();
	await expect(page.getByText('Rank')).toBeVisible();
	await expect(page.getByText(/90 days/i)).toBeVisible();
	await expect(page.getByText(/Clear product\./).first()).toBeVisible();
	await expect(page.getByText('combined.feedback')).toBeVisible();

	await page.locator('details summary').click();
	await expect(page.getByText('Overall: Good work.')).toBeVisible();
	await expect(page.getByRole('link', { name: /Live application/i })).toBeVisible();

	await page.goto('/results/res_unknown-team');
	await expect(
		page.getByRole('heading', { name: /This results link is not available/i })
	).toBeVisible();
});

test('records audience choice, sends a team email, and provides team certificates', async ({
	page
}) => {
	await completeJudgeReviewAndRelease(page);

	await expect(page.getByText('First place', { exact: true }).first()).toBeVisible();
	await page.locator('#audience-team').selectOption('team-null-pointer');
	await expect(page.getByText(/Audience choice recorded/i)).toBeVisible();
	await expect(page.locator('#audience-team')).toHaveValue('team-null-pointer');

	await page
		.getByRole('checkbox', { name: /Show Null Pointer on the public winners page/i })
		.check();
	await expect(page.getByText(/Public showcase approved/i)).toBeVisible();

	await expect(
		page.getByText('First place + Audience choice').filter({ visible: true }).first()
	).toBeVisible();
	await expect(
		page
			.getByText(/BW27-1ST-[0-9A-F]{6}/)
			.filter({ visible: true })
			.first()
	).toBeVisible();
	await expect(page.getByText('Certificate summary')).toBeVisible();
	await expect(page.locator('.certificate-sheet').first()).toHaveAttribute(
		'aria-label',
		/Build Week.*11 Jan 2027.*18 Jan 2027.*issued.*BW27-1ST-/
	);

	await page.getByRole('button', { name: /Send results email to Null Pointer/i }).click();
	await expect(page.getByText(/Results email recorded for Null Pointer/i)).toBeVisible();

	await page.evaluate(() => {
		window.print = () => {
			document.documentElement.dataset.printCalled = 'true';
		};
	});
	await page.getByRole('button', { name: /^Print certificate$/i }).click();
	await expect(page.locator('html')).toHaveAttribute('data-print-called', 'true');

	const pngPromise = page.waitForEvent('download');
	await page
		.getByRole('button', { name: /Download PNG certificate for Null Pointer/i })
		.first()
		.click();
	const png = await pngPromise;
	expect(png.suggestedFilename()).toMatch(
		/^build-week-2027_first-place-audience-choice_null-pointer_issue-tracker_/
	);
	expect(png.suggestedFilename()).toMatch(/BW27-1ST-[0-9A-F]{6}\.png$/);
	const pngBytes = await readFile(await png.path());
	expect(pngBytes.readUInt32BE(16)).toBe(3508);
	expect(pngBytes.readUInt32BE(20)).toBe(2480);

	const pdfPromise = page.waitForEvent('download');
	await page
		.getByRole('button', { name: /Download PDF certificate for Null Pointer/i })
		.first()
		.click();
	const pdf = await pdfPromise;
	expect(pdf.suggestedFilename()).toMatch(
		/^build-week-2027_first-place-audience-choice_null-pointer_issue-tracker_/
	);
	expect(pdf.suggestedFilename()).toMatch(/BW27-1ST-[0-9A-F]{6}\.pdf$/);
	const pdfText = await readFile(await pdf.path(), 'utf8');
	expect(pdfText).toContain('/Count 1');
	expect(pdfText).toContain('/MediaBox [0 0 841.89 595.28]');

	await page.getByRole('button', { name: /Mark event complete/i }).click();
	await page.getByRole('button', { name: /^Mark complete$/i }).click();
	await expect(page.getByText(/is complete\. Its archive is read-only/i)).toBeVisible();
	await expect(page.getByText(/This event is complete and read-only/i)).toBeVisible();

	await page.goto('/admin/events');
	await page
		.getByRole('article')
		.filter({ hasText: 'Build Week — Community build week' })
		.getByRole('link', { name: /View archive/i })
		.click();
	await expect(page.getByText('Read-only archive')).toBeVisible();
	await expect(page.getByText('Final scores are visible to organisers')).toBeVisible();
	await page
		.getByRole('button', { name: /Resend email/i })
		.first()
		.click();
	await expect(page.getByText(/Results email recorded for Null Pointer/i)).toBeVisible();

	await page.goto('/winners');
	await expect(page.getByRole('heading', { name: 'Past winners' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Issue Tracker' })).toBeVisible();
	await expect(page.getByText('Null Pointer')).toBeVisible();
	await expect(page.getByText('First place + Audience choice').first()).toBeVisible();
	await expect(
		page
			.getByRole('article')
			.filter({ hasText: 'Issue Tracker' })
			.getByRole('link', { name: /Live application/i })
	).toBeVisible();
	await expect(page.getByText('Final average')).toHaveCount(0);
	await expect(page.getByText('Normalised score')).toHaveCount(0);
	await expect(page.getByText('81.67')).toHaveCount(0);
	await expect(page.getByText(/judge feedback/i)).toHaveCount(0);
});

test('keeps the session results route useful without an active session', async ({ page }) => {
	await page.goto('/results');
	await expect(page.getByRole('heading', { name: /Open your private team link/i })).toBeVisible();
	await expect(page.getByRole('link', { name: /Request a link/i })).toBeVisible();
});
