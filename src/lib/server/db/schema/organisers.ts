import { sql } from 'drizzle-orm';
import { boolean, check, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { user } from './auth.js';

/**
 * Application-level organiser access. Authentication answers who the person is;
 * membership in this table authorises them to manage Build Week.
 *
 * Build Week has one global organiser. `is_primary` is always true and unique
 * (plus a check constraint), so the database itself refuses a second organiser
 * row even if two provisioning runs race or a future code path forgets to check.
 */
export const organisers = pgTable(
	'organisers',
	{
		userId: text('user_id')
			.primaryKey()
			.references(() => user.id, { onDelete: 'cascade' }),
		isPrimary: boolean('is_primary').default(true).notNull().unique(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(table) => [check('organisers_is_primary_check', sql`${table.isPrimary} = true`)]
);
