import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: 'src',
	testMatch: '**/*.e2e.{ts,js}',
	fullyParallel: true,
	timeout: 45_000,
	expect: { timeout: 8_000 },
	use: {
		baseURL: 'http://127.0.0.1:4173'
	},
	webServer: {
		command: 'pnpm build && pnpm preview --host 127.0.0.1',
		url: 'http://127.0.0.1:4173',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	}
});
