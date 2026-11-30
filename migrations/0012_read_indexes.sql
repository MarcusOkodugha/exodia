-- Reads that ran on every friends refresh scanned all of a person's events or every command (30 Nov: 5.2 million
-- rows read in a day, over the free 5 million, so the app's server calls failed). These indexes let each read
-- touch only the rows it returns.
CREATE INDEX IF NOT EXISTS events_profile_kind ON events (profile, kind, at);
CREATE INDEX IF NOT EXISTS commands_name ON commands (name, at);
