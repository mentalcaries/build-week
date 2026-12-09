import { expect, test, type Page } from '@playwright/test';

async function signInAsOrganiser(page: Page) {
	await page.goto('/admin/login');
	await page.getByRole('button', { name: /Email my admin link/i }).click();
	await expect(page.getByRole('heading', { name: /Check your inbox/i })).toBeVisible();
	await page.getByRole('button', { name: /Continue to dashboard/i }).click();
	await expect(page.getByRole('heading', { name: /event\.config/i })).toBeVisible();
}

test('previews public event states and persists the selected theme', async ({ page }) => {
	await page.goto('/');

	await expect(
		page.getByRole('heading', { name: /ONE WEEK\. BUILD YOUR OWN THING/i })
	).toBeVisible();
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
});

test('registers a solo builder with client-side validation', async ({ page }) => {
	await page.goto('/');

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
	await page.getByRole('button', { name: /Save assignment/i }).click();
	await expect(page.getByText(/Idris Bello assigned to Byte Me/i)).toBeVisible();
});

test('filters solo builders from the team screen shortcut', async ({ page }) => {
	await signInAsOrganiser(page);
	await page.goto('/admin/registrants?filter=solo');

	await expect(page.getByRole('button', { name: 'Solo' })).toHaveClass(/text-accent/);
	await expect(page.getByRole('main')).toContainText('Idris Bello');
});

test('opens passwordless access and submits one final project', async ({ page }) => {
	await page.goto('/access');
	await page.locator('#access-email').fill('maya@example.com');
	await page.getByRole('button', { name: /Email my submission link/i }).click();
	await expect(page.getByRole('heading', { name: /Check your inbox/i })).toBeVisible();

	await page.getByRole('link', { name: /Open demo link/i }).click();
	await expect(page.getByRole('heading', { name: /You’re on the team/i })).toBeVisible();
	await page.getByRole('link', { name: /Open secure submission/i }).click();
	await expect(page.getByRole('heading', { name: /SHOW YOUR WORK/i })).toBeVisible();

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
	await page.getByRole('button', { name: /^Register whole team$/i }).click();
	await expect(page.getByRole('heading', { name: /Scoped Crew/i })).toBeVisible();

	await page.getByRole('link', { name: /Request submission link/i }).click();
	await page.locator('#access-email').fill('captain.scope@example.com');
	await page.getByRole('button', { name: /Email my submission link/i }).click();
	await expect(page.getByText(/Scoped Crew/i)).toBeVisible();
	await page.getByRole('link', { name: /Open demo link/i }).click();
	await expect(page.getByRole('heading', { name: /You’re on the team/i })).toBeVisible();
	await expect(page.getByRole('main')).toContainText('Scoped Crew');
	await page.getByRole('link', { name: /Open secure submission/i }).click();
	await expect(page.getByRole('complementary')).toContainText('Scoped Crew');
	await expect(page.getByRole('complementary')).toContainText('Captain Scope');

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
	await page.getByRole('button', { name: /Email my submission link/i }).click();
	await page.getByRole('link', { name: /Open demo link/i }).click();
	await page.getByRole('link', { name: /Open secure submission/i }).click();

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
	await otherTeamPage.getByRole('button', { name: /Email my submission link/i }).click();
	await otherTeamPage.getByRole('link', { name: /Open demo link/i }).click();
	await otherTeamPage.getByRole('link', { name: /Open secure submission/i }).click();
	await expect(otherTeamPage.getByRole('complementary')).toContainText('Null Pointer');

	await expect(page.getByText(/Submit for Byte Me as Maya Okonkwo/i)).toBeVisible();
	await page.getByRole('button', { name: /Confirm final submission/i }).click();
	await expect(page.getByRole('heading', { name: /Project submitted/i })).toBeVisible();

	type StoredPrototype = {
		submissions: Array<{ teamId: string; submittedBy: string }>;
	};
	const stored = await page.evaluate<StoredPrototype>(() => {
		const raw = localStorage.getItem('build-week-prototype-v1');
		return raw ? (JSON.parse(raw) as StoredPrototype) : { submissions: [] };
	});
	expect(stored.submissions).toHaveLength(1);
	expect(stored.submissions[0]).toMatchObject({
		teamId: 'team-byte-me',
		submittedBy: 'Maya Okonkwo'
	});

	await otherTeamPage.reload();
	await expect(otherTeamPage.getByRole('complementary')).toContainText('Null Pointer');
	await expect(otherTeamPage.getByRole('heading', { name: /Project submitted/i })).toHaveCount(0);
	await otherTeamPage.close();
});

test('keeps the public and submission layouts within a mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);

	await page.goto('/access');
	await page.locator('#access-email').fill('maya@example.com');
	await page.getByRole('button', { name: /Email my submission link/i }).click();
	await page.getByRole('link', { name: /Open demo link/i }).click();
	await page.getByRole('link', { name: /Open secure submission/i }).click();
	await expect(page.locator('#app-url')).toBeVisible();
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
		.toBe(true);
});

test('keeps the organiser pages within a mobile viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await signInAsOrganiser(page);

	for (const path of [
		'/admin/event',
		'/admin/registrants',
		'/admin/teams',
		'/admin/teams/team-byte-me',
		'/admin/messages'
	]) {
		await page.goto(path);
		await expect
			.poll(() =>
				page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
			)
			.toBe(true);
	}
});
