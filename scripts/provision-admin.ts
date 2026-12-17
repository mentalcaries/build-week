import 'dotenv/config';
import { provisionOrganiser } from '../src/lib/server/auth/organisers.js';
import { createDatabase } from '../src/lib/server/db/client.js';
import {
	parseProvisionEnv,
	ServerEnvError,
	type ProvisionEnv
} from '../src/lib/server/env-schema.js';
import { safeErrorMessage } from '../src/lib/server/log.js';

function readProvisionEnv(): ProvisionEnv | null {
	try {
		return parseProvisionEnv(process.env);
	} catch (error) {
		if (error instanceof ServerEnvError) {
			console.error('Cannot provision the initial organiser — check your environment:');
			for (const issue of error.issues) console.error(`  - ${issue}`);
			return null;
		}
		throw error;
	}
}

async function main(): Promise<void> {
	const env = readProvisionEnv();
	if (!env) {
		process.exitCode = 1;
		return;
	}

	try {
		// Provisioning uses the direct (non-pooled) Neon connection string.
		const db = createDatabase(env.DATABASE_DIRECT_URL);
		const result = await provisionOrganiser(db, { email: env.INITIAL_ADMIN_EMAIL });

		console.log(`Initial organiser ready: ${result.email}`);
		console.log(`  Auth user: ${result.createdUser ? 'created' : 'already existed'}`);
		console.log(`  Organiser access: ${result.createdOrganiser ? 'granted' : 'already present'}`);
	} catch (error) {
		console.error('Failed to provision the initial organiser.');
		console.error(`  ${safeErrorMessage(error)}`);
		process.exitCode = 1;
	}
}

await main();
