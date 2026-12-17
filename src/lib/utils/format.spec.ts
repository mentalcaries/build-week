import { describe, expect, it } from 'vitest';
import { formatEventDate, formatEventDateTime, zonedDateTimeToDate } from './format';

describe('event timezone handling', () => {
	it('treats datetime-local values as wall-clock time in UTC', () => {
		expect(zonedDateTimeToDate('2027-01-11T17:00', 'UTC')?.toISOString()).toBe(
			'2027-01-11T17:00:00.000Z'
		);
		expect(formatEventDateTime('2027-01-11T17:00', 'UTC')).toBe('11 Jan 2027, 17:00');
	});

	it('converts event wall-clock time from IANA timezones', () => {
		expect(zonedDateTimeToDate('2027-01-11T17:00', 'America/New_York')?.toISOString()).toBe(
			'2027-01-11T22:00:00.000Z'
		);
		expect(zonedDateTimeToDate('2027-07-11T17:00', 'America/New_York')?.toISOString()).toBe(
			'2027-07-11T21:00:00.000Z'
		);
	});

	it('formats dates in the configured event timezone', () => {
		expect(formatEventDate('2027-01-11T17:00', 'America/New_York')).toBe('11 Jan 2027');
		expect(formatEventDate('', 'UTC')).toBe('to be announced');
	});

	it('rejects wall-clock times skipped by spring-forward', () => {
		expect(zonedDateTimeToDate('2027-03-14T02:30', 'America/New_York')).toBeNull();
	});

	it.each(['2027-02-29T12:00', '2027-02-30T12:00', '2027-13-01T12:00', '2027-01-11T24:00'])(
		'rejects invalid calendar date or time %s',
		(value) => expect(zonedDateTimeToDate(value)).toBeNull()
	);

	it('accepts leap day in a leap year', () => {
		expect(zonedDateTimeToDate('2028-02-29T12:00')?.toISOString()).toBe('2028-02-29T12:00:00.000Z');
	});

	it('selects the earlier occurrence of an ambiguous fall-back time', () => {
		expect(zonedDateTimeToDate('2027-11-07T01:30', 'America/New_York')?.toISOString()).toBe(
			'2027-11-07T05:30:00.000Z'
		);
	});
});
