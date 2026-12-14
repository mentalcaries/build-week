import { defineConfig } from '@playwright/test';
import config from './playwright.config';

export default defineConfig({
	...config,
	testMatch: 'routes/app.e2e.ts',
	use: { baseURL: 'http://127.0.0.1:4174' },
	webServer: {
		command: 'pnpm build:prototype && pnpm preview:prototype --host 127.0.0.1 --port 4174',
		url: 'http://127.0.0.1:4174',
		reuseExistingServer: false,
		timeout: 120_000
	}
});
