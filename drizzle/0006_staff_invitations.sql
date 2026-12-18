-- Pending invitations are separate from enabled accounts and workspace data.
CREATE TABLE IF NOT EXISTS remobile_staff_invitations (
  id TEXT PRIMARY KEY,
  digest TEXT NOT NULL UNIQUE,
  issuer_key TEXT NOT NULL,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin','manager','technician')),
  scope TEXT NOT NULL CHECK (scope IN ('own','all') AND (role = 'technician' OR scope = 'all')),
  created_at INTEGER NOT NULL,
  expires INTEGER NOT NULL CHECK (expires > created_at)
);
