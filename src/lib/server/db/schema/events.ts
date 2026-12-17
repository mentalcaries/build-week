import { customType, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { EventConfig, Registrant, Team } from '#lib/types.js';

const timestampRange = customType<{ data: string }>({ dataType: () => 'tstzrange' });

export const events = pgTable('events', {
	id: uuid().defaultRandom().primaryKey(),
	name: text().notNull(),
	nameKey: text('name_key').notNull().unique(),
	buildStart: text('build_start').notNull(),
	buildEnd: text('build_end').notNull(),
	timezone: text().notNull(),
	rulesVersion: text('rules_version').notNull(),
	registrationState: text('registration_state')
		.$type<EventConfig['registrationState']>()
		.default('not_open')
		.notNull(),
	publishedAt: timestamp('published_at', { withTimezone: true, mode: 'string' }),
	registrationOpensAt: timestamp('registration_opens_at', { withTimezone: true }),
	// The migration adds a GiST exclusion constraint to prevent overlapping windows.
	registrationWindow: timestampRange('registration_window'),
	// Team membership, captains and event-wide email uniqueness are updated together.
	teams: jsonb().$type<Team[]>().default([]).notNull(),
	registrants: jsonb().$type<Registrant[]>().default([]).notNull(),
	revision: integer().default(0).notNull()
});
