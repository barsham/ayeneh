ALTER TABLE results ADD COLUMN participant_json TEXT;
--> statement-breakpoint
ALTER TABLE story_results ADD COLUMN participant_json TEXT;
--> statement-breakpoint
CREATE TABLE collection_results (
 submission_id TEXT PRIMARY KEY,
 melbourne_time TEXT NOT NULL,
 display_name TEXT NOT NULL,
 participant_json TEXT NOT NULL,
 test_id TEXT NOT NULL,
 answers_json TEXT NOT NULL,
 version INTEGER NOT NULL CHECK (version=1)
) STRICT;
