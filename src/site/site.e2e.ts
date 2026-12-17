import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const pages = [
	{ path: '/', title: 'Build Week', heading: /ENGINEER,\s*NOT VIBE\s*CODER/i },
	{ path: '/about', title: 'What is Build Week?', heading: /Build something.\s*Together./i },
	{ path: '/rules', title: 'Competition rules — Build Week', heading: 'Competition rules' },
	{
		path: '/register',
		title: 'Registration — Build Week',
		heading: /NEXT BUILD\.\s*COMING\s*SOON/i
	}
];

for (const entry of pages) {
	test(`serves ${entry.path} directly with no prototype controls or forms`, async ({ page }) => {
		const response = await page.goto(entry.path);
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(entry.title);
		await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible();
		await expect(page.getByRole('link', { name: /Past winners/i })).toHaveCount(0);
		await expect(page.getByText('FRONTEND PROTOTYPE')).toHaveCount(0);
		await expect(page.getByRole('button', { name: /Preview state/i })).toHaveCount(0);
		await expect(page.locator('form, input, textarea, select')).toHaveCount(0);
		expect(await page.evaluate(() => localStorage.getItem('build-week-prototype-v2'))).toBeNull();

		// Every local page link in the release must resolve without a backend.
		const links = await page
			.locator('a[href^="/"]')
			.evaluateAll((elements) => [
				...new Set(elements.map((element) => element.getAttribute('href')!))
			]);
		for (const link of links) {
			expect((await page.request.get(link)).status(), link).toBe(200);
		}
	});
}

test('serves public link preview metadata and its image without JavaScript', async ({
	browser,
	baseURL
}) => {
	const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
	const origin = 'https://buildweek.nauthstar.com';
	const imagePath = '/brand/build-week-og.png';

	try {
		for (const { path, title } of pages) {
			await page.goto(`${path}?source=share`);
			const head = page.locator('head');
			const description = head.locator('meta[name="description"]');
			await expect(description).toHaveAttribute('content', /\S/);
			await expect(page).toHaveTitle(title);
			await expect(head.locator('title')).toHaveCount(1);
			await expect(head.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + path);
			await expect(head.locator('meta[property="og:url"]')).toHaveAttribute(
				'content',
				origin + path
			);
			await expect(head.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
			await expect(head.locator('meta[property="og:description"]')).toHaveAttribute(
				'content',
				(await description.getAttribute('content'))!
			);
			await expect(head.locator('meta[property="og:image"]')).toHaveAttribute(
				'content',
				origin + imagePath
			);
			await expect(head.locator('meta[name="twitter:card"]')).toHaveAttribute(
				'content',
				'summary_large_image'
			);
			await expect(head.locator('meta[name="twitter:image"]')).toHaveAttribute(
				'content',
				origin + imagePath
			);
			await expect(head.locator('meta[name="generator"]')).toHaveCount(0);
		}

		const response = await page.request.get(imagePath);
		expect(response.ok()).toBe(true);
		expect(response.headers()['content-type']).toBe('image/png');
		const image = await response.body();
		expect(image.readUInt32BE(16)).toBe(1200);
		expect(image.readUInt32BE(20)).toBe(630);
	} finally {
		await page.close();
	}
});

test('registration stays coming soon even with a persisted prototype event', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem(
			'build-week-prototype-v2',
			'{"version":3,"activeEventId":"event-build-week"}'
		);
	});
	await page.goto('/');
	await page
		.getByRole('link', { name: /^REGISTER/i })
		.first()
		.click();
	await expect(page).toHaveURL(/\/register$/);
	await expect(page.getByRole('heading', { name: /NEXT BUILD\.\s*COMING\s*SOON/i })).toBeVisible();
	await expect(page.getByText(/build\.dates\s*=\s*to be announced/)).toBeVisible();
	const panel = page.getByRole('complementary', { name: 'No event scheduled yet' });
	await expect(panel).toContainText('event.pending');
	const cursor = page.locator('#landing-title .terminal-cursor');
	await expect(cursor).toHaveCSS('animation-name', 'terminal-cursor-blink');
	const editor = page.getByTestId('code-build-panel');
	await expect(editor).toBeVisible();
	const code = editor.locator('.code-viewport');
	const initialCode = await code.innerText();
	await expect.poll(() => code.innerText()).not.toBe(initialCode);
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(cursor).toHaveCSS('animation-name', 'none');
	await expect(code).toContainText('export async function run');
	await expect(editor.locator('.caret')).toHaveCount(0);
	await expect(page.locator('form, input')).toHaveCount(0);
});

test('theme preference persists without storing application data', async ({ page }) => {
	await page.goto('/');
	await page
		.getByRole('banner')
		.getByRole('button', { name: /Switch to light mode/i })
		.click();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
	expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['bw-theme']);
});

test('unpublished routes return real 404s rather than a SPA fallback or redirects', async ({
	request
}) => {
	for (const path of [
		'/judge',
		'/judge/access',
		'/access',
		'/access/example-token',
		'/register/team',
		'/submit',
		'/results',
		'/results/example-token',
		'/winners',
		'/join',
		'/why-build-week',
		'/does-not-exist'
	]) {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status(), path).toBe(404);
		expect(response.headers()['location'], path).toBeUndefined();
		expect(await response.text()).toContain('Page not found');
	}
});

test('public pages and the closed registration page work without JavaScript', async ({
	browser
}) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	for (const entry of pages) {
		await page.goto(entry.path);
		await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible();
	}
	await page.goto('/');
	for (const selector of [
		'.hero-lede',
		'.hero-actions',
		'.manifesto-copy',
		'.chapter-1 .chapter-copy > p:last-child',
		'.chapter-2 .chapter-copy > p:last-child',
		'.chapter-3 .chapter-copy > p:last-child'
	]) {
		expect(
			await page.locator(selector).evaluate((element) => getComputedStyle(element).opacity)
		).toBe('1');
	}
	await page
		.getByRole('link', { name: /^REGISTER/i })
		.first()
		.click();
	await expect(page).toHaveURL(/\/register$/);
	await context.close();
});

test('keeps the public site inside mobile and short viewports', async ({ page }) => {
	for (const viewport of [
		{ width: 390, height: 844 },
		{ width: 1280, height: 600 }
	]) {
		await page.setViewportSize(viewport);
		for (const entry of pages) {
			await page.goto(entry.path);
			await expect
				.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
				.toBe(true);
		}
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

test('desktop chapters still activate and reduced motion reveals all chapters', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 1000 });
	await page.goto('/');
	const top = await page
		.locator('.standards-stage')
		.evaluate((element) => (element as HTMLElement).offsetTop);
	await page.evaluate((y) => window.scrollTo(0, y + innerHeight * 1.15), top);
	await expect(page.locator('.chapter-2')).toHaveClass(/active/);
	await page.evaluate(() => window.scrollBy(0, innerHeight * 1.5));
	await expect(page.locator('.chapter-3')).toHaveClass(/active/);

	await page.emulateMedia({ reducedMotion: 'reduce' });
	for (const chapter of ['chapter-1', 'chapter-2', 'chapter-3']) {
		const body = page.locator(`.${chapter} .chapter-copy > p:last-child`);
		await body.scrollIntoViewIfNeeded();
		await expect
			.poll(() => body.evaluate((element) => getComputedStyle(element).opacity))
			.toBe('1');
	}
});

test('publishes only the expected static pages and no mock application bundle', async () => {
	// Cloudflare Workers Build Output Specification (adapter-cloudflare v10).
	const assetsDir = '.cloudflare/output/v1/workers/default/assets';
	const htmlFiles = (await readdir(assetsDir)).filter((name) => name.endsWith('.html')).sort();
	expect(htmlFiles).toEqual(['404.html', 'about.html', 'index.html', 'rules.html']);

	async function checkBundles(directory: string): Promise<void> {
		for (const entry of await readdir(directory, { withFileTypes: true })) {
			const path = join(directory, entry.name);
			if (entry.isDirectory()) await checkBundles(path);
			else if (entry.name.endsWith('.js')) {
				const content = await readFile(path, 'utf8');
				expect(content, path).not.toContain('build-week-prototype-v2');
				expect(content, path).not.toContain('organiser@example.com');
				expect(content, path).not.toContain('judge@example.com');
				expect(content, path).not.toMatch(
					/phase 02 complete|session\.checks|Neon Postgres|authentication foundation|checked against the database|prototype shortcut|backend phase|preview only · changes stay/i
				);
			}
		}
	}
	await checkBundles(join(assetsDir, '_app'));
});
