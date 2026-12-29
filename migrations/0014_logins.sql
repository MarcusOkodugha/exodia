-- Logging in with Google or an email and a code (Marcus's ask, 28 Dec). A login points to one log. No passwords.
-- login_tickets: one attempt at logging in, gone after a day; codes and tickets are only kept hashed.
-- The Worker also makes these tables by itself if needed.
CREATE TABLE IF NOT EXISTS logins (
  id TEXT PRIMARY KEY,
  profile TEXT NOT NULL,
  kind TEXT NOT NULL,
  email TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS logins_profile ON logins (profile);
CREATE INDEX IF NOT EXISTS logins_email ON logins (email);
CREATE TABLE IF NOT EXISTS login_tickets (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  state TEXT,
  bind TEXT,
  email TEXT,
  subject TEXT,
  sure INTEGER NOT NULL DEFAULT 0,
  first TEXT,
  last TEXT,
  code TEXT,
  tries INTEGER NOT NULL DEFAULT 0,
  back TEXT,
  at INTEGER NOT NULL,
  proved INTEGER
);
CREATE INDEX IF NOT EXISTS login_tickets_state ON login_tickets (state);
CREATE INDEX IF NOT EXISTS login_tickets_at ON login_tickets (at);
CREATE INDEX IF NOT EXISTS login_tickets_subject ON login_tickets (subject);
