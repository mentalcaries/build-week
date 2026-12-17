import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

/** @type {string} */
const directUrl =
	process.env.DATABASE_DIRECT_URL ?? 'postgresql://missing-env-set-DATABASE_DIRECT_URL';

export default defineConfig({
	schema: './src/lib/server/db/schema/index.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: {
		url: directUrl
	},
	strict: true,
	verbose: true
});
