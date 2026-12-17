CREATE TABLE story_results (
 submission_id TEXT PRIMARY KEY,
 melbourne_time TEXT NOT NULL,
 display_name TEXT NOT NULL CHECK (length(display_name) <= 60),
 choices_json TEXT NOT NULL CHECK (json_array_length(choices_json) = 12),
 version INTEGER NOT NULL CHECK (version = 1)
) STRICT;
