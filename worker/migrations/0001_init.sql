CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workspaces (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plans_json TEXT NOT NULL DEFAULT '[]',
  active_plan_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS system_defaults (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  defaults_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plan_shares (
  id TEXT PRIMARY KEY NOT NULL,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL COLLATE NOCASE,
  plan_id TEXT NOT NULL,
  plan_snapshot_json TEXT NOT NULL,
  permission TEXT NOT NULL DEFAULT 'read',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plan_shares_recipient ON plan_shares(recipient_email);