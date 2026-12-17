CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_key" text NOT NULL,
	"build_start" text NOT NULL,
	"build_end" text NOT NULL,
	"timezone" text NOT NULL,
	"rules_version" text NOT NULL,
	"registration_state" text DEFAULT 'not_open' NOT NULL,
	"published_at" timestamp with time zone,
	"teams" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"registrants" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "events_name_key_unique" UNIQUE("name_key")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "events_one_open_registration" ON "events" USING btree ("registration_state") WHERE "events"."registration_state" = 'open';