-- Routes of hikes, runs and rides (Marcus, 2 Jan: "link it to my Apple Health"). One row a workout, its id is when it started.
-- state: 0 the file waits in Workers KV for the person's own device to read it, 1 the route is here, 2 deleted (kept so it never comes back).
-- route_doors: the private address a phone sends routes to, only its SHA-256. The Worker also makes these tables by itself if needed.
CREATE TABLE IF NOT EXISTS routes (
  profile TEXT NOT NULL,
  id TEXT NOT NULL,
  date TEXT NOT NULL,
  state INTEGER NOT NULL DEFAULT 0,
  data TEXT,
  at INTEGER NOT NULL,
  PRIMARY KEY (profile, id)
);
CREATE INDEX IF NOT EXISTS routes_at ON routes (profile, at);
CREATE TABLE IF NOT EXISTS route_doors (
  profile TEXT PRIMARY KEY,
  hash TEXT NOT NULL UNIQUE,
  at INTEGER NOT NULL,
  used INTEGER
);
