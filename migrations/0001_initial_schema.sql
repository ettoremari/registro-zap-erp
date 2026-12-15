PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  code TEXT,
  address TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  unit_id TEXT REFERENCES units(id),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('org_admin','unit_manager','operator','viewer')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS professionals (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  unit_id TEXT REFERENCES units(id),
  name TEXT NOT NULL,
  professional_id TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vaccines (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,
  manufacturer TEXT,
  presentation TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id),
  unit_id TEXT NOT NULL REFERENCES units(id),
  vaccine_id TEXT NOT NULL REFERENCES vaccines(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('entry','application','loss','adjustment','transfer_in','transfer_out')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  batch_number TEXT,
  expires_on TEXT,
  reference_type TEXT,
  reference_id TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vaccination_records (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  unit_id TEXT REFERENCES units(id),
  professional_id TEXT REFERENCES professionals(id),
  source_system TEXT NOT NULL DEFAULT 'erp',
  external_id TEXT,
  vaccination_date TEXT NOT NULL,
  vaccination_location TEXT,
  source_folder TEXT,
  vaccines_performed INTEGER,
  remaining_stock_reported INTEGER,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','reviewed','reconciled','cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (source_system, external_id)
);

CREATE TABLE IF NOT EXISTS record_vaccines (
  id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL REFERENCES vaccination_records(id) ON DELETE CASCADE,
  vaccine_id TEXT REFERENCES vaccines(id),
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  batch_number TEXT
);

CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY,
  record_id TEXT NOT NULL REFERENCES vaccination_records(id) ON DELETE CASCADE,
  storage_provider TEXT NOT NULL DEFAULT 'r2',
  object_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  content_type TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS integration_events (
  id TEXT PRIMARY KEY,
  source_system TEXT NOT NULL,
  external_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'received',
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT,
  UNIQUE (source_system, external_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  organization_id TEXT REFERENCES organizations(id),
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_records_date ON vaccination_records(vaccination_date);
CREATE INDEX IF NOT EXISTS idx_records_unit ON vaccination_records(unit_id, vaccination_date);
CREATE INDEX IF NOT EXISTS idx_inventory_unit_vaccine ON inventory_movements(unit_id, vaccine_id, created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
