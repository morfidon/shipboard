CREATE TABLE "feature_flag" (
	"key" text PRIMARY KEY NOT NULL,
	"percent" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "feature_flag_percent_check" CHECK ("feature_flag"."percent" between 0 and 100)
);
--> statement-breakpoint
-- The flags our code asks for, each off for everyone until we change it.
INSERT INTO "feature_flag" ("key", "percent") VALUES ('my-issues', 0);
