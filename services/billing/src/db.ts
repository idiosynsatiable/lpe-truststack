import Database from "better-sqlite3";

export type Plan = "free" | "pro" | "enterprise";

export function openDb(path: string) {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS orgs (
      org_id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      stripe_customer_id TEXT,
      plan TEXT NOT NULL,
      seats INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      stripe_event_id TEXT PRIMARY KEY,
      received_at TEXT NOT NULL
    );
  `);

  return db;
}
