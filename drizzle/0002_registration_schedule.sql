DROP INDEX "events_one_open_registration";--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "registration_opens_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "registration_window" "tstzrange";--> statement-breakpoint
-- Preserve registration for a previously opened event until its original kickoff.
DO $$
DECLARE
	legacy record;
	start_local timestamp;
	kickoff timestamptz;
BEGIN
	FOR legacy IN SELECT id, build_start, timezone, published_at FROM events
		WHERE registration_state = 'open' AND published_at IS NOT NULL
	LOOP
		BEGIN
			start_local := legacy.build_start::timestamp;
			-- Resolve ambiguous wall times the same way as existing event dates.
			kickoff := start_local AT TIME ZONE 'UTC';
			FOR adjustment IN 1..2 LOOP
				kickoff := kickoff + (start_local - (kickoff AT TIME ZONE legacy.timezone));
			END LOOP;
			IF kickoff > greatest(legacy.published_at, CURRENT_TIMESTAMP)
				AND (kickoff AT TIME ZONE legacy.timezone) = start_local THEN
				UPDATE events SET registration_window = tstzrange(
					greatest(legacy.published_at, CURRENT_TIMESTAMP), kickoff, '[)'
				) WHERE id = legacy.id;
			END IF;
		EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow OR invalid_parameter_value THEN
			-- Invalid legacy dates remain editable, but never accept registrations.
			NULL;
		END;
	END LOOP;
END $$;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_registration_windows_disjoint"
	EXCLUDE USING gist ("registration_window" WITH &&);
