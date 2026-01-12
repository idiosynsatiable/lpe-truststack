CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY NOT NULL,
    created_at TEXT NOT NULL,
    prev_record_hash TEXT,
    content_hash TEXT NOT NULL,
    context_hash TEXT NOT NULL,
    record_hash TEXT NOT NULL UNIQUE,
    payload_json TEXT NOT NULL,
    signer_pubkey TEXT,
    signature TEXT
);

CREATE INDEX IF NOT EXISTS idx_records_created_at ON records(created_at);
CREATE INDEX IF NOT EXISTS idx_records_record_hash ON records(record_hash);
