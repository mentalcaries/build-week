import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'build-week',
		compatibilityDate: '2026-12-14',
		env: {
			DATABASE_URL: bindings.secret(),
			BETTER_AUTH_SECRET: bindings.secret(),
			BETTER_AUTH_URL: bindings.secret(),
			RESEND_API_KEY: bindings.secret(),
			EMAIL_FROM: bindings.secret()
		},
		assets: {
			htmlHandling: 'drop-trailing-slash',
			notFoundHandling: 'none'
		}
	}
});
