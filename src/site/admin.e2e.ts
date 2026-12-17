import { expect, test } from '@playwright/test';

test('organiser pages and mutations require an organiser session', async ({ request }) => {
	for (const path of [
		'/admin',
		'/admin/events',
		'/admin/event',
		'/admin/teams',
		'/admin/registrants',
		'/admin/participants'
	]) {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status(), path).toBe(303);
		expect(response.headers()['location'], path).toBe('/admin/login');
	}
	const response = await request.post('/admin/manage', {
		headers: { origin: 'http://127.0.0.1:4173' },
		data: { kind: 'createEvent' },
		maxRedirects: 0
	});
	expect(response.status()).toBe(303);
	expect(response.headers()['location']).toBe('/admin/login');
});

test('login page renders without backend configuration and fails closed', async ({ page }) => {
	const response = await page.goto('/admin/login');
	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle(/Organiser sign in/);
	await expect(
		page.getByRole('heading', { level: 1, name: /RUN THE\s*BUILD\s*WEEK/i })
	).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Organiser sign in' })).toBeVisible();
	await expect(
		page.getByText('Sign-in is temporarily unavailable. Please try again later.')
	).toBeVisible();
	await expect(page.locator('#admin-email')).toBeVisible();
	await expect(page.locator('#admin-email')).toHaveAttribute('type', 'email');
	await expect(page.getByRole('button', { name: /Email my sign-in link/i })).toBeVisible();
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
	await expect(page.getByText('FRONTEND PROTOTYPE')).toHaveCount(0);
	await expect(page.getByRole('link', { name: /Past winners/i })).toHaveCount(0);
	expect(await page.evaluate(() => localStorage.getItem('build-week-prototype-v2'))).toBeNull();
});

test('unconfigured login form keeps the email and shows a safe error without JavaScript', async ({
	browser
}) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/admin/login');
	await page.locator('#admin-email').fill('organiser@example.com');
	await page.getByRole('button', { name: /Email my sign-in link/i }).click();
	await expect(page.locator('#admin-email-error')).toContainText(
		'Sign-in is temporarily unavailable. Please try again later.'
	);
	await expect(page.locator('#admin-email')).toHaveValue('organiser@example.com');
	await expect(page).toHaveURL(/\/admin\/login$/);
	await context.close();
});

test('login form rejects malformed emails before touching the backend', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/admin/login');
	// Remove native email validation so the server-side validation path is exercised.
	await page.locator('#admin-email').evaluate((element) => element.setAttribute('type', 'text'));
	await page.locator('#admin-email').fill('not-an-email');
	await page.getByRole('button', { name: /Email my sign-in link/i }).click();
	await expect(page.locator('#admin-email-error')).toContainText(
		'Enter a valid organiser email address.'
	);
	await expect(page.locator('#admin-email')).toHaveValue('not-an-email');
	await context.close();
});

test('magic-link landing page requires an explicit confirmation POST', async ({ page }) => {
	await page.goto('/admin/verify');
	await expect(page.getByRole('heading', { level: 1, name: 'LINK NOT VALID' })).toBeVisible();
	await expect(page.getByRole('link', { name: /Request a new link/i })).toHaveAttribute(
		'href',
		'/admin/login'
	);

	const token = 'A'.repeat(43);
	await page.goto(`/admin/verify?token=${token}`);
	await expect(page.getByRole('heading', { level: 1, name: /ONE CLICK AWAY/i })).toBeVisible();
	const form = page.locator('form');
	await expect(form).toHaveAttribute('method', 'POST');
	await expect(form).toHaveAttribute('action', '/admin/verify/confirm');
	await expect(form.locator('input[name="token"]')).toHaveValue(token);
	await expect(form.getByRole('button', { name: /Continue to organiser console/i })).toBeVisible();
	// No GET link to the token-consuming endpoint may be exposed to link scanners.
	await expect(page.locator('a[href*="/api/auth/magic-link/verify"]')).toHaveCount(0);
	expect(await page.content()).not.toContain('/api/auth/magic-link/verify');
	await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'same-origin');
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
});

for (const javaScriptEnabled of [true, false]) {
	test(`submitting the landing-page confirmation form is accepted by the handler (JS ${javaScriptEnabled ? 'on' : 'off'})`, async ({
		browser
	}) => {
		const context = await browser.newContext({ javaScriptEnabled });
		const page = await context.newPage();
		await page.goto(`/admin/verify?token=${'A'.repeat(43)}`);
		const [response] = await Promise.all([
			page.waitForResponse(
				(candidate) =>
					candidate.url().endsWith('/admin/verify/confirm') &&
					candidate.request().method() === 'POST'
			),
			page.getByRole('button', { name: /Continue to organiser console/i }).click()
		]);
		// The deployment is unconfigured, so 503 is the expected handler outcome;
		// 403 would mean the browser's Origin was rejected.
		expect(response.status()).toBe(503);
		await expect(
			page.getByText('Sign-in is temporarily unavailable. Please try again later.')
		).toBeVisible();
		await context.close();
	});
}

test('magic-link confirmation rejects cross-origin, malformed, and unconfigured requests', async ({
	request
}) => {
	const origin = 'http://127.0.0.1:4173';

	const crossOrigin = await request.post('/admin/verify/confirm', {
		headers: { origin: 'https://evil.example' },
		form: { token: 'A'.repeat(43) }
	});
	expect(crossOrigin.status()).toBe(403);

	const malformed = await request.post('/admin/verify/confirm', {
		headers: { origin },
		form: { token: 'too-short' },
		maxRedirects: 0
	});
	expect(malformed.status()).toBe(303);
	expect(malformed.headers()['location']).toBe('/admin/login?error=link');
	expect(malformed.headers()['cache-control']).toBe('no-store');

	const unconfigured = await request.post('/admin/verify/confirm', {
		headers: { origin },
		form: { token: 'A'.repeat(43) },
		maxRedirects: 0
	});
	expect(unconfigured.status()).toBe(503);
	expect(await unconfigured.text()).toContain('Sign-in is temporarily unavailable');
});

test('auth API fails closed when the backend is not configured', async ({ request }) => {
	const response = await request.get('/api/auth/get-session');
	expect(response.status()).toBe(503);
	expect(await response.text()).toContain('Sign-in is temporarily unavailable');
});
