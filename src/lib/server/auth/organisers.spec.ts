import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import type { Database } from '../db/client.js';
import { organisers, user } from '../db/schema/index.js';
import {
	findOrganiserByUserId,
	isOrganiserEmail,
	normalizeEmail,
	OrganiserConflictError,
	provisionOrganiser
} from './organisers.js';

const dialect = new PgDialect();

interface FakeUser {
	id: string;
	email: string;
	name: string;
	emailVerified: boolean;
}

interface FakeState {
	users: FakeUser[];
	organisers: Set<string>;
	insertedUsers: Record<string, unknown>[];
	insertedOrganisers: Record<string, unknown>[];
	updatedUsers: Record<string, unknown>[];
}

function createFakeDatabase(
	initial: Partial<Omit<FakeState, 'organisers'>> & {
		organisers?: Iterable<string>;
		simulateUserRace?: boolean;
	} = {}
) {
	const state: FakeState = {
		users: [...(initial.users ?? [])],
		organisers: new Set(initial.organisers ?? []),
		insertedUsers: [],
		insertedOrganisers: [],
		updatedUsers: []
	};

	const db = {
		select(selection: Record<string, unknown> = {}) {
			return {
				from(table: unknown) {
					if (table === user) {
						return {
							where(condition: unknown) {
								const { params } = dialect.sqlToQuery(condition as never);
								const email = String(params[0]);
								return {
									limit: () =>
										Promise.resolve(
											state.users
												.filter((row) => row.email === email)
												.map((row) => {
													const projected: Record<string, unknown> = {};
													if ('id' in selection) projected.id = row.id;
													if ('emailVerified' in selection) {
														projected.emailVerified = row.emailVerified;
													}
													return projected;
												})
										)
								};
							}
						};
					}
					if (table !== organisers) throw new Error('Unexpected select table.');

					const makeQuery = (condition?: unknown) => ({
						limit: () => {
							let rows = state.users.filter((row) => state.organisers.has(row.id));
							if (condition !== undefined) {
								const { sql: text, params } = dialect.sqlToQuery(condition as never);
								const value = String(params[0]);
								if (text.includes('"user"."email"')) {
									rows = rows.filter((row) => row.email === value);
								} else if (text.includes('"organisers"."user_id"')) {
									rows = rows.filter((row) => row.id === value);
								} else {
									throw new Error(`Unexpected where clause: ${text}`);
								}
							}
							return Promise.resolve(
								rows.map((row) => {
									const projected: Record<string, unknown> = {};
									if ('id' in selection) projected.id = row.id;
									if ('email' in selection) projected.email = row.email;
									if ('name' in selection) projected.name = row.name;
									if ('userId' in selection) projected.userId = row.id;
									return projected;
								})
							);
						}
					});

					return {
						innerJoin(other: unknown) {
							if (other !== user) throw new Error('Unexpected join table.');
							return {
								where(condition: unknown) {
									return makeQuery(condition);
								},
								limit: () => makeQuery().limit()
							};
						}
					};
				}
			};
		},
		update(table: unknown) {
			return {
				set(values: Record<string, unknown>) {
					return {
						where: (condition: unknown) => {
							const { params } = dialect.sqlToQuery(condition as never);
							if (table !== user) throw new Error('Unexpected update table.');
							const target = state.users.find((row) => row.id === params[0]);
							if (target) Object.assign(target, values);
							state.updatedUsers.push(values);
							return Promise.resolve();
						}
					};
				}
			};
		},
		insert(table: unknown) {
			return {
				values(values: Record<string, unknown>) {
					return {
						onConflictDoNothing() {
							return {
								returning: () => {
									if (table === user) {
										if (state.users.some((row) => row.email === values.email)) {
											return Promise.resolve([]);
										}
										if (initial.simulateUserRace) {
											state.users.push({
												id: 'racing-user',
												email: String(values.email),
												name: String(values.name),
												emailVerified: true
											});
											return Promise.resolve([]);
										}
										const row: FakeUser = {
											id: String(values.id),
											email: String(values.email),
											name: String(values.name),
											emailVerified: Boolean(values.emailVerified)
										};
										state.users.push(row);
										state.insertedUsers.push(values);
										return Promise.resolve([{ id: row.id }]);
									}

									if (table !== organisers) throw new Error('Unexpected insert table.');
									const userId = String(values.userId);
									// Mirrors the real database's single-row unique/check
									// constraint on organisers.is_primary.
									if (state.organisers.size > 0) return Promise.resolve([]);
									state.organisers.add(userId);
									state.insertedOrganisers.push(values);
									return Promise.resolve([{ userId }]);
								}
							};
						}
					};
				}
			};
		}
	};

	return { db: db as unknown as Database, state };
}

describe('normalizeEmail', () => {
	it('trims and lowercases addresses consistently', () => {
		expect(normalizeEmail('  Organiser@BuildWeek.ORG \n')).toBe('organiser@buildweek.org');
		expect(normalizeEmail('ORGANISER@buildweek.org')).toBe(
			normalizeEmail('organiser@buildweek.org')
		);
	});
});

describe('provisionOrganiser', () => {
	it('creates a verified auth user and organiser membership for a new address', async () => {
		const { db, state } = createFakeDatabase();
		const result = await provisionOrganiser(db, { email: '  Organiser@BuildWeek.org  ' });

		expect(result.userId).toMatch(/^[0-9a-f-]{36}$/);
		expect(result).toEqual({
			userId: result.userId,
			email: 'organiser@buildweek.org',
			createdUser: true,
			createdOrganiser: true
		});
		expect(state.insertedUsers).toHaveLength(1);
		expect(state.insertedUsers[0]).toMatchObject({
			id: result.userId,
			email: 'organiser@buildweek.org',
			name: 'Build Week organiser',
			emailVerified: true
		});
		expect(state.insertedOrganisers).toEqual([{ userId: result.userId }]);
		expect(state.organisers.has(result.userId)).toBe(true);
	});

	it('is idempotent when the same organiser already exists', async () => {
		const existing: FakeUser = {
			id: 'user-1',
			email: 'organiser@buildweek.org',
			name: 'Organiser',
			emailVerified: true
		};
		const { db, state } = createFakeDatabase({ users: [existing], organisers: ['user-1'] });
		const result = await provisionOrganiser(db, { email: 'Organiser@BuildWeek.org' });

		expect(result).toEqual({
			userId: 'user-1',
			email: 'organiser@buildweek.org',
			createdUser: false,
			createdOrganiser: false
		});
		expect(state.insertedUsers).toEqual([]);
		expect(state.insertedOrganisers).toEqual([]);
		expect(state.updatedUsers).toEqual([]);
	});

	it('fails clearly instead of provisioning a second organiser for a different address', async () => {
		const existing: FakeUser = {
			id: 'user-1',
			email: 'organiser@buildweek.org',
			name: 'Organiser',
			emailVerified: true
		};
		const { db, state } = createFakeDatabase({ users: [existing], organisers: ['user-1'] });

		await expect(
			provisionOrganiser(db, { email: 'someone-else@buildweek.org' })
		).rejects.toBeInstanceOf(OrganiserConflictError);
		expect([...state.organisers]).toEqual(['user-1']);
		expect(state.insertedUsers).toEqual([]);
		expect(state.insertedOrganisers).toEqual([]);
		expect(state.users).toHaveLength(1);
	});

	it('allows only one winner when two different provisioning runs race', async () => {
		const { db, state } = createFakeDatabase();

		const results = await Promise.allSettled([
			provisionOrganiser(db, { email: 'first@buildweek.org' }),
			provisionOrganiser(db, { email: 'second@buildweek.org' })
		]);

		const fulfilled = results.filter((result) => result.status === 'fulfilled');
		const rejected = results.filter((result) => result.status === 'rejected');
		expect(fulfilled).toHaveLength(1);
		expect(rejected).toHaveLength(1);
		expect(rejected[0]?.status === 'rejected' && rejected[0].reason).toBeInstanceOf(
			OrganiserConflictError
		);
		expect(state.organisers.size).toBe(1);
		expect(state.insertedOrganisers).toHaveLength(1);
		expect(state.users.filter((row) => row.email === 'first@buildweek.org')).toHaveLength(1);
		expect(state.users.filter((row) => row.email === 'second@buildweek.org')).toHaveLength(1);
	});

	it('verifies an existing unverified user and grants missing organiser access', async () => {
		const existing: FakeUser = {
			id: 'user-2',
			email: 'organiser@buildweek.org',
			name: 'Organiser',
			emailVerified: false
		};
		const { db, state } = createFakeDatabase({ users: [existing] });
		const result = await provisionOrganiser(db, { email: 'organiser@buildweek.org' });

		expect(result).toEqual({
			userId: 'user-2',
			email: 'organiser@buildweek.org',
			createdUser: false,
			createdOrganiser: true
		});
		expect(state.updatedUsers).toEqual([{ emailVerified: true }]);
		expect(state.users[0]?.emailVerified).toBe(true);
		expect(state.insertedOrganisers).toEqual([{ userId: 'user-2' }]);
	});

	it('recovers the user id when a concurrent insert wins the unique email race', async () => {
		const { db, state } = createFakeDatabase({ simulateUserRace: true });
		const result = await provisionOrganiser(db, { email: 'organiser@buildweek.org' });

		expect(result.userId).toBe('racing-user');
		expect(result.email).toBe('organiser@buildweek.org');
		expect(result.createdUser).toBe(false);
		expect(result.createdOrganiser).toBe(true);
		expect(state.insertedOrganisers).toEqual([{ userId: 'racing-user' }]);
	});
});

describe('organiser lookups', () => {
	it('matches organiser emails case-insensitively against the stored lowercase address', async () => {
		const { db } = createFakeDatabase({
			users: [
				{
					id: 'user-1',
					email: 'organiser@buildweek.org',
					name: 'Organiser',
					emailVerified: true
				}
			],
			organisers: ['user-1']
		});

		await expect(isOrganiserEmail(db, '  ORGANISER@BuildWeek.org ')).resolves.toBe(true);
		await expect(isOrganiserEmail(db, 'stranger@buildweek.org')).resolves.toBe(false);
	});

	it('only treats users with an organisers row as organisers', async () => {
		const { db } = createFakeDatabase({
			users: [
				{
					id: 'user-1',
					email: 'organiser@buildweek.org',
					name: 'Organiser',
					emailVerified: true
				}
			]
		});

		await expect(isOrganiserEmail(db, 'organiser@buildweek.org')).resolves.toBe(false);
	});

	it('returns organiser details by user id', async () => {
		const { db } = createFakeDatabase({
			users: [
				{
					id: 'user-1',
					email: 'organiser@buildweek.org',
					name: 'Organiser',
					emailVerified: true
				}
			],
			organisers: ['user-1']
		});

		await expect(findOrganiserByUserId(db, 'user-1')).resolves.toEqual({
			id: 'user-1',
			email: 'organiser@buildweek.org',
			name: 'Organiser'
		});
		await expect(findOrganiserByUserId(db, 'user-2')).resolves.toBeNull();
	});
});
