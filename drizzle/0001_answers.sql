ALTER TABLE results ADD COLUMN answers_json TEXT CHECK (answers_json IS NULL OR json_array_length(answers_json) = 72);
