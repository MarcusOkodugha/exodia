-- Notes on every device (Marcus's yes, 22 Dec). data is null when the note was deleted, and {"locked":true} with no
-- words when it was locked: a locked note's text is never here. The Worker also makes this table by itself if needed.
CREATE TABLE IF NOT EXISTS notes (
  profile TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT,
  updated INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  PRIMARY KEY (profile, id)
);
CREATE INDEX IF NOT EXISTS notes_seq ON notes (profile, seq);
