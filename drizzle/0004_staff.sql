-- Kept outside workspaces. Staff access is shared by real and demo.
CREATE TABLE IF NOT EXISTS remobile_staff (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','technician')),
  scope TEXT NOT NULL CHECK (scope IN ('own','all')),
  password_hash TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
-- The environment owner is identified by the reserved id 'owner'.
CREATE TABLE IF NOT EXISTS remobile_sessions (
  digest TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS remobile_sessions_account ON remobile_sessions(account_id);
CREATE INDEX IF NOT EXISTS remobile_sessions_expires ON remobile_sessions(expires);
CREATE TABLE IF NOT EXISTS remobile_staff_log (
  id INTEGER PRIMARY KEY,
  actor TEXT NOT NULL,
  username TEXT NOT NULL,
  action TEXT NOT NULL,
  role TEXT NOT NULL,
  scope TEXT NOT NULL,
  at TEXT NOT NULL
);
