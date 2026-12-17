import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema/index.js';

/**
 * Create a Drizzle client over Neon's stateless HTTP driver. It is safe to
 * keep at module scope on Workers because each query is an independent fetch.
 */
export function createDatabase(url: string) {
	const sql = neon(url);
	return drizzle(sql, { schema });
}

export type Database = ReturnType<typeof createDatabase>;
