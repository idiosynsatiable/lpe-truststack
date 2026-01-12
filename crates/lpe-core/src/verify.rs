use crate::crypto;
use crate::errors::{LpeError, Result};
use crate::record::Record;

#[derive(Debug)]
pub struct VerifyResult {
    pub ok: bool,
    pub checked: usize,
    pub error: Option<String>,
}

/// Verify the entire chain of records
pub fn verify_chain(records: &[Record]) -> Result<VerifyResult> {
    if records.is_empty() {
        return Ok(VerifyResult {
            ok: true,
            checked: 0,
            error: None,
        });
    }

    let mut prev_hash: Option<String> = None;

    for (idx, record) in records.iter().enumerate() {
        // Check chain continuity
        if record.prev_record_hash != prev_hash {
            return Ok(VerifyResult {
                ok: false,
                checked: idx,
                error: Some(format!(
                    "chain break at record {}: expected prev_hash {:?}, got {:?}",
                    idx, prev_hash, record.prev_record_hash
                )),
            });
        }

        // Recompute record hash
        let payload_json = serde_json::to_string(&record.payload)
            .map_err(|e| LpeError::ChainVerificationFailed(e.to_string()))?;

        let computed_hash = Record::compute_record_hash(
            record.prev_record_hash.as_deref(),
            &record.created_at.to_rfc3339(),
            &record.content_hash,
            &record.context_hash,
            &payload_json,
        );

        if computed_hash != record.record_hash {
            return Ok(VerifyResult {
                ok: false,
                checked: idx,
                error: Some(format!(
                    "hash mismatch at record {}: computed {}, stored {}",
                    idx, computed_hash, record.record_hash
                )),
            });
        }

        // Verify signature if present
        if let (Some(pubkey), Some(sig)) = (&record.signer_pubkey, &record.signature) {
            let message = Record::signing_message(&record.record_hash);
            if let Err(e) = crypto::verify(pubkey, &message, sig) {
                return Ok(VerifyResult {
                    ok: false,
                    checked: idx,
                    error: Some(format!("signature verification failed at record {}: {}", idx, e)),
                });
            }
        }

        prev_hash = Some(record.record_hash.clone());
    }

    Ok(VerifyResult {
        ok: true,
        checked: records.len(),
        error: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::crypto::new_signing_key;
    use crate::record::{Context, Payload};
    use chrono::Utc;
    use uuid::Uuid;

    #[test]
    fn test_verify_empty_chain() {
        let result = verify_chain(&[]).unwrap();
        assert!(result.ok);
        assert_eq!(result.checked, 0);
    }

    #[test]
    fn test_verify_valid_chain() {
        let sk = new_signing_key();
        let ctx = Context {
            user_id: Some("test".into()),
            host_id: None,
            tool: None,
            model: None,
            command: None,
            inputs: vec![],
            tags: vec![],
        };

        let payload1 = Payload {
            artifact_name: "test1".into(),
            artifact_mime: None,
            artifact_bytes_sha256: crypto::sha256_hex(b"data1"),
            context: ctx.clone(),
            notes: None,
        };

        let payload_json1 = serde_json::to_string(&payload1).unwrap();
        let content_hash1 = crypto::sha256_hex(payload_json1.as_bytes());
        let context_hash1 = ctx.hash_hex().unwrap();
        let created_at1 = Utc::now();
        let record_hash1 = Record::compute_record_hash(
            None,
            &created_at1.to_rfc3339(),
            &content_hash1,
            &context_hash1,
            &payload_json1,
        );

        let sig1 = crypto::sign(&sk, &Record::signing_message(&record_hash1));
        let pk1 = hex::encode(sk.verifying_key().to_bytes());

        let record1 = Record {
            id: Uuid::new_v4(),
            created_at: created_at1,
            prev_record_hash: None,
            content_hash: content_hash1,
            context_hash: context_hash1,
            record_hash: record_hash1.clone(),
            payload: payload1,
            signer_pubkey: Some(pk1),
            signature: Some(sig1),
        };

        let result = verify_chain(&[record1]).unwrap();
        assert!(result.ok);
        assert_eq!(result.checked, 1);
    }

    #[test]
    fn test_verify_tampered_hash() {
        let ctx = Context {
            user_id: Some("test".into()),
            host_id: None,
            tool: None,
            model: None,
            command: None,
            inputs: vec![],
            tags: vec![],
        };

        let payload = Payload {
            artifact_name: "test".into(),
            artifact_mime: None,
            artifact_bytes_sha256: crypto::sha256_hex(b"data"),
            context: ctx.clone(),
            notes: None,
        };

        let mut record = Record {
            id: Uuid::new_v4(),
            created_at: Utc::now(),
            prev_record_hash: None,
            content_hash: "wrong_hash".into(),
            context_hash: ctx.hash_hex().unwrap(),
            record_hash: "tampered".into(),
            payload,
            signer_pubkey: None,
            signature: None,
        };

        let result = verify_chain(&[record]).unwrap();
        assert!(!result.ok);
        assert!(result.error.unwrap().contains("hash mismatch"));
    }
}
