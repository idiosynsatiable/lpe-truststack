use chrono::Utc;
use ed25519_dalek::SigningKey;
use hex::encode as hex_encode;
use sqlx::{Row, SqlitePool};
use uuid::Uuid;

use crate::crypto;
use crate::errors::{LpeError, Result};
use crate::record::{Context, Payload, Record};

pub struct Store {
    pool: SqlitePool,
}

impl Store {
    pub async fn connect(database_url: &str) -> Result<Self> {
        let pool = SqlitePool::connect(database_url).await?;
        Ok(Self { pool })
    }

    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }

    /// Create a new provenance record
    pub async fn create_record(
        &self,
        artifact_name: &str,
        artifact_mime: Option<&str>,
        artifact_bytes: &[u8],
        context: Context,
        notes: Option<&str>,
        signing_key: Option<&SigningKey>,
    ) -> Result<Record> {
        let id = Uuid::new_v4();
        let created_at = Utc::now();

        // Compute hashes
        let artifact_bytes_sha256 = crypto::sha256_hex(artifact_bytes);
        let context_hash = context.hash_hex()?;

        let payload = Payload {
            artifact_name: artifact_name.to_string(),
            artifact_mime: artifact_mime.map(|s| s.to_string()),
            artifact_bytes_sha256,
            context,
            notes: notes.map(|s| s.to_string()),
        };

        let payload_json = serde_json::to_string(&payload)?;
        let content_hash = crypto::sha256_hex(payload_json.as_bytes());

        // Get previous record hash
        let prev_record_hash = self.get_latest_record_hash().await?;

        // Compute record hash
        let record_hash = Record::compute_record_hash(
            prev_record_hash.as_deref(),
            &created_at.to_rfc3339(),
            &content_hash,
            &context_hash,
            &payload_json,
        );

        // Optional signature
        let (signer_pubkey, signature) = if let Some(sk) = signing_key {
            let sig = crypto::sign(sk, &Record::signing_message(&record_hash));
            let pk = hex_encode(sk.verifying_key().to_bytes());
            (Some(pk), Some(sig))
        } else {
            (None, None)
        };

        // Insert into database
        sqlx::query(
            r#"
            INSERT INTO records (
                id, created_at, prev_record_hash, content_hash, context_hash,
                record_hash, payload_json, signer_pubkey, signature
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(id)
        .bind(created_at)
        .bind(&prev_record_hash)
        .bind(&content_hash)
        .bind(&context_hash)
        .bind(&record_hash)
        .bind(&payload_json)
        .bind(&signer_pubkey)
        .bind(&signature)
        .execute(&self.pool)
        .await?;

        Ok(Record {
            id,
            created_at,
            prev_record_hash,
            content_hash,
            context_hash,
            record_hash,
            payload,
            signer_pubkey,
            signature,
        })
    }

    /// Get the latest record hash for chain continuity
    async fn get_latest_record_hash(&self) -> Result<Option<String>> {
        let row = sqlx::query("SELECT record_hash FROM records ORDER BY created_at DESC LIMIT 1")
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.get("record_hash")))
    }

    /// Fetch all records ordered by creation time
    pub async fn fetch_all(&self) -> Result<Vec<Record>> {
        let rows = sqlx::query("SELECT * FROM records ORDER BY created_at ASC")
            .fetch_all(&self.pool)
            .await?;

        let mut records = Vec::new();
        for row in rows {
            let payload_json: String = row.get("payload_json");
            let payload: Payload = serde_json::from_str(&payload_json)?;

            records.push(Record {
                id: row.get("id"),
                created_at: row.get("created_at"),
                prev_record_hash: row.get("prev_record_hash"),
                content_hash: row.get("content_hash"),
                context_hash: row.get("context_hash"),
                record_hash: row.get("record_hash"),
                payload,
                signer_pubkey: row.get("signer_pubkey"),
                signature: row.get("signature"),
            });
        }

        Ok(records)
    }

    /// Fetch records within a date range
    pub async fn fetch_range(
        &self,
        start: chrono::DateTime<Utc>,
        end: chrono::DateTime<Utc>,
    ) -> Result<Vec<Record>> {
        let rows = sqlx::query(
            "SELECT * FROM records WHERE created_at >= ? AND created_at <= ? ORDER BY created_at ASC",
        )
        .bind(start)
        .bind(end)
        .fetch_all(&self.pool)
        .await?;

        let mut records = Vec::new();
        for row in rows {
            let payload_json: String = row.get("payload_json");
            let payload: Payload = serde_json::from_str(&payload_json)?;

            records.push(Record {
                id: row.get("id"),
                created_at: row.get("created_at"),
                prev_record_hash: row.get("prev_record_hash"),
                content_hash: row.get("content_hash"),
                context_hash: row.get("context_hash"),
                record_hash: row.get("record_hash"),
                payload,
                signer_pubkey: row.get("signer_pubkey"),
                signature: row.get("signature"),
            });
        }

        Ok(records)
    }
}
