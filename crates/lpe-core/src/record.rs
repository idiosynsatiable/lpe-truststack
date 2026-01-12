use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::crypto;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Context {
    pub user_id: Option<String>,
    pub host_id: Option<String>,
    pub tool: Option<String>,    // e.g. "ffmpeg 6.1", "photoshop", "pipeline@sha"
    pub model: Option<String>,   // e.g. "sdxl@onnx", "whisper-large-v3"
    pub command: Option<String>, // human-readable command line or UI action
    pub inputs: Vec<String>,     // record_hashes or file hashes for parent inputs
    pub tags: Vec<String>,
}

impl Context {
    pub fn hash_hex(&self) -> Result<String, serde_json::Error> {
        let json = serde_json::to_vec(self)?;
        Ok(crypto::sha256_hex(&json))
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Payload {
    pub artifact_name: String,
    pub artifact_mime: Option<String>,
    pub artifact_bytes_sha256: String,
    pub context: Context,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Record {
    pub id: Uuid,
    pub created_at: DateTime<Utc>,
    pub prev_record_hash: Option<String>,
    pub content_hash: String,
    pub context_hash: String,
    pub record_hash: String,
    pub payload: Payload,
    pub signer_pubkey: Option<String>,
    pub signature: Option<String>,
}

impl Record {
    pub fn compute_record_hash(
        prev_record_hash: Option<&str>,
        created_at_rfc3339: &str,
        content_hash: &str,
        context_hash: &str,
        payload_json: &str,
    ) -> String {
        crypto::blake3_hex(&[
            prev_record_hash.unwrap_or("").as_bytes(),
            created_at_rfc3339.as_bytes(),
            content_hash.as_bytes(),
            context_hash.as_bytes(),
            payload_json.as_bytes(),
        ])
    }

    pub fn signing_message(record_hash: &str) -> Vec<u8> {
        record_hash.as_bytes().to_vec()
    }
}
