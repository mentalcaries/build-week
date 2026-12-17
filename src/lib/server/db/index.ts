import { getServerEnv } from '../env.js';
import { createDatabase, type Database } from './client.js';

let database: Database | null = null;

export function getDb(): Database {
	database ??= createDatabase(getServerEnv().DATABASE_URL);
	return database;
}

export function resetDbForTests(): void {
	database = null;
}
