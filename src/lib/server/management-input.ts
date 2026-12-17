import { z } from 'zod';
const id = z.uuid();
const name = z.string().trim().min(1).max(160);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/);
const details = z.object({
	name,
	buildStart: date,
	buildEnd: date,
	registrationOpens: z.union([date, z.literal('')]).optional()
});
export type EventDateInput = z.infer<typeof details>;

export const managementCommand = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('createEvent'), details }),
	z.object({ kind: z.literal('switchEvent'), eventId: id }),
	z.object({ kind: z.literal('updateEvent'), eventId: id, details }),
	z.object({ kind: z.literal('setRegistrationOpen'), eventId: id, open: z.boolean() }),
	z.object({ kind: z.literal('publishEvent'), eventId: id }),
	z.object({ kind: z.literal('useRegistrationSchedule'), eventId: id }),
	z.object({ kind: z.literal('createTeam'), eventId: id, name }),
	z.object({ kind: z.literal('assignRegistrant'), eventId: id, registrantId: id, teamId: id }),
	z.object({ kind: z.literal('unassignRegistrant'), eventId: id, registrantId: id }),
	z.object({ kind: z.literal('removeRegistrant'), eventId: id, registrantId: id })
]);

const member = z.object({ name: z.string().max(160), email: z.string().max(254) });

export const registrationCommand = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('individual'),
		eventId: id,
		input: member.extend({
			entryType: z.enum(['solo', 'individual-team']),
			teamName: z.string().max(160).optional()
		})
	}),
	z.object({
		kind: z.literal('wholeTeam'),
		eventId: id,
		input: z.object({
			teamName: z.string().max(160),
			captain: member,
			members: z.array(member).max(3)
		})
	})
]);
