/**
 * Ordered, append-only migrations. Never edit a shipped entry; add a new one.
 * Times are Unix milliseconds. Tables are STRICT so SQLite enforces column types.
 */
export const MIGRATIONS: { version: number; name: string; sql: string }[] = [
  {
    version: 1,
    name: 'init',
    sql: `
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email_hash BLOB NOT NULL UNIQUE,
  email_enc BLOB NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified_at INTEGER,
  role TEXT NOT NULL DEFAULT 'crew' CHECK (role IN ('crew','mod','admin')),
  age_band TEXT NOT NULL CHECK (age_band IN ('teen','adult')),
  created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash BLOB NOT NULL,
  label TEXT NOT NULL,
  trusted_at INTEGER,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER,
  UNIQUE (user_id, token_hash)
) STRICT;

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  auth_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
) STRICT;
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE refresh_tokens (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  token_hash BLOB NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
) STRICT;
CREATE INDEX refresh_session ON refresh_tokens(session_id);

CREATE TABLE otp_challenges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email','new_device','reset')),
  device_token_hash BLOB NOT NULL,
  code_hash BLOB NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  sends INTEGER NOT NULL DEFAULT 1,
  last_sent_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX otp_user ON otp_challenges(user_id);

CREATE TABLE pods (
  number INTEGER PRIMARY KEY CHECK (number BETWEEN 1 AND 100000),
  user_id TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('claimed','sealed','reserved')),
  department TEXT,
  spot TEXT,
  show_public INTEGER NOT NULL DEFAULT 0 CHECK (show_public IN (0,1)),
  claimed_at INTEGER NOT NULL
) STRICT;
CREATE INDEX pods_department ON pods(department) WHERE status = 'claimed';
CREATE INDEX pods_claimed_at ON pods(claimed_at) WHERE status = 'claimed';

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE count_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL CHECK (source IN ('instagram','manual')),
  value INTEGER NOT NULL,
  taken_at INTEGER NOT NULL
) STRICT;

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT,
  action TEXT NOT NULL,
  meta TEXT,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX audit_created ON audit_log(created_at);
`,
  },
  {
    version: 2,
    name: 'seat_holds',
    sql: `
-- A tapped seat is held for one browser while its owner books it (like ticketing).
CREATE TABLE pod_holds (
  number INTEGER PRIMARY KEY CHECK (number BETWEEN 1 AND 100000),
  device_hash BLOB NOT NULL,
  ip_hash BLOB NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  department TEXT,
  show_public INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX holds_device ON pod_holds(device_hash);
CREATE INDEX holds_user ON pod_holds(user_id);
CREATE INDEX holds_ip ON pod_holds(ip_hash, created_at);
-- Passenger counts now come from real bookings, not a stored number.
DELETE FROM settings WHERE key IN ('on_board', 'count_mode');
DROP TABLE count_snapshots;
`,
  },
  {
    version: 3,
    name: 'mail_usage',
    sql: `
-- Free mail plans have a daily cap. Counted here so a restart cannot forget it.
CREATE TABLE mail_usage (
  day TEXT NOT NULL,
  provider TEXT NOT NULL,
  sent INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, provider)
) STRICT;
`,
  },
  {
    version: 4,
    name: 'boarding_no',
    sql: `
-- Passenger number on the boarding pass: the order people joined in. Given once, never reused.
ALTER TABLE users ADD COLUMN boarding_no INTEGER;
UPDATE users SET boarding_no = r.n
  FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY email_verified_at, created_at, id) AS n FROM users WHERE email_verified_at IS NOT NULL) AS r
 WHERE users.id = r.id;
CREATE UNIQUE INDEX users_boarding_no ON users(boarding_no);
INSERT INTO settings (key, value, updated_at) SELECT 'boarding_seq', CAST(COALESCE(MAX(boarding_no), 0) AS TEXT), 0 FROM users;
`,
  },
  {
    version: 5,
    name: 'devices_token',
    sql: `
-- "Has someone already boarded from this browser?" is asked on every visit to the booking page.
CREATE INDEX devices_token ON devices(token_hash);
`,
  },
  {
    version: 6,
    name: 'dashboard_access',
    sql: `
-- People the owner lets into the dashboard. Addresses are locked like everyone else's.
CREATE TABLE dashboard_access (
  email_hash BLOB PRIMARY KEY,
  email_enc BLOB NOT NULL,
  added_at INTEGER NOT NULL
) STRICT;
-- Deleting your account removes everything we hold about you, this included.
CREATE TRIGGER dashboard_access_gone AFTER DELETE ON users WHEN OLD.email_verified_at IS NOT NULL
BEGIN
  DELETE FROM dashboard_access WHERE email_hash = OLD.email_hash;
END;
`,
  },
  {
    version: 7,
    name: 'country',
    sql: `
-- The country a passenger last opened the site from. Only that: no city, no coordinates.
ALTER TABLE users ADD COLUMN country TEXT CHECK (country IS NULL OR length(country) = 2);
`,
  },
];
