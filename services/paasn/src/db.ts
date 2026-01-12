import Database from "better-sqlite3";

export function openDb(path: string) {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS policies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id TEXT NOT NULL,
      name TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      policy_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS policy_decisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id TEXT NOT NULL,
      policy_id INTEGER NOT NULL,
      artifact_hash TEXT NOT NULL,
      decision TEXT NOT NULL,
      reason TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (policy_id) REFERENCES policies(id)
    );

    CREATE TABLE IF NOT EXISTS attestations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      org_id TEXT NOT NULL,
      record_hash TEXT NOT NULL UNIQUE,
      attestation_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_policies_org_id ON policies(org_id);
    CREATE INDEX IF NOT EXISTS idx_policy_decisions_org_id ON policy_decisions(org_id);
    CREATE INDEX IF NOT EXISTS idx_attestations_org_id ON attestations(org_id);
    CREATE INDEX IF NOT EXISTS idx_attestations_record_hash ON attestations(record_hash);
  `);

  return db;
}
