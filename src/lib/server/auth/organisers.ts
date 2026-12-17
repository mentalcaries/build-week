import { eq } from 'drizzle-orm';
import type { Database } from '../db/client.js';
import { organisers, user } from '../db/schema/index.js';

export interface Organiser {
	id: string;
	email: string;
	name: string;
}

export class OrganiserConflictError extends Error {
	constructor() {
		super(
			'Another organiser is already provisioned. Build Week supports one global organiser; remove the existing organiser before provisioning a different email address.'
		);
		this.name = 'OrganiserConflictError';
	}
}

export function normalizeEmail(value: string): string {
	return value.trim().toLowerCase();
}

/** Look up organiser access by authenticated user id. */
export async function findOrganiserByUserId(
	db: Database,
	userId: string
): Promise<Organiser | null> {
	const [row] = await db
		.select({ id: user.id, email: user.email, name: user.name })
		.from(organisers)
		.innerJoin(user, eq(user.id, organisers.userId))
		.where(eq(organisers.userId, userId))
		.limit(1);

	return row ?? null;
}

/** Whether an email belongs to a provisioned organiser. */
export async function isOrganiserEmail(db: Database, email: string): Promise<boolean> {
	const [row] = await db
		.select({ userId: organisers.userId })
		.from(organisers)
		.innerJoin(user, eq(user.id, organisers.userId))
		.where(eq(user.email, normalizeEmail(email)))
		.limit(1);

	return Boolean(row);
}

async function findCurrentOrganiser(
	db: Database
): Promise<{ userId: string; email: string } | null> {
	const [row] = await db
		.select({ userId: organisers.userId, email: user.email })
		.from(organisers)
		.innerJoin(user, eq(user.id, organisers.userId))
		.limit(1);

	return row ?? null;
}

export interface ProvisionResult {
	userId: string;
	email: string;
	createdUser: boolean;
	createdOrganiser: boolean;
}

/**
 * Idempotently grant the single global organiser role to an email address.
 * This is used by the provisioning script only; no public route calls it.
 *
 * If a different organiser already exists the operation fails with
 * OrganiserConflictError instead of silently granting a second administrator.
 */
export async function provisionOrganiser(
	db: Database,
	input: { email: string; name?: string }
): Promise<ProvisionResult> {
	const email = normalizeEmail(input.email);

	const currentOrganiser = await findCurrentOrganiser(db);
	if (currentOrganiser) {
		if (currentOrganiser.email !== email) throw new OrganiserConflictError();

		const [existingUser] = await db
			.select({ id: user.id, emailVerified: user.emailVerified })
			.from(user)
			.where(eq(user.email, email))
			.limit(1);
		if (!existingUser) throw new Error('Could not find the existing organiser auth user.');

		if (!existingUser.emailVerified) {
			await db.update(user).set({ emailVerified: true }).where(eq(user.id, existingUser.id));
		}

		return {
			userId: currentOrganiser.userId,
			email,
			createdUser: false,
			createdOrganiser: false
		};
	}

	const [existing] = await db
		.select({ id: user.id, emailVerified: user.emailVerified })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	let userId = existing?.id;
	let createdUser = false;

	if (existing) {
		if (!existing.emailVerified) {
			await db.update(user).set({ emailVerified: true }).where(eq(user.id, existing.id));
		}
	} else {
		const [inserted] = await db
			.insert(user)
			.values({
				id: crypto.randomUUID(),
				name: input.name?.trim() || 'Build Week organiser',
				email,
				emailVerified: true
			})
			.onConflictDoNothing({ target: user.email })
			.returning({ id: user.id });

		if (inserted) {
			userId = inserted.id;
			createdUser = true;
		} else {
			const [concurrent] = await db
				.select({ id: user.id })
				.from(user)
				.where(eq(user.email, email))
				.limit(1);
			userId = concurrent?.id;
		}
	}

	if (!userId) throw new Error('Could not create or find the initial organiser auth user.');

	// The unique/check constraints on is_primary make this insert the atomic
	// single-organiser gate: at most one concurrent provisioning run can win.
	const inserted = await db
		.insert(organisers)
		.values({ userId })
		.onConflictDoNothing()
		.returning({ userId: organisers.userId });

	if (inserted.length > 0) {
		return { userId, email, createdUser, createdOrganiser: true };
	}

	const winner = await findCurrentOrganiser(db);
	if (!winner || winner.userId !== userId) throw new OrganiserConflictError();

	return { userId, email, createdUser, createdOrganiser: false };
}
