use blake3::Hasher as Blake3Hasher;
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use hex::{decode as hex_decode, encode as hex_encode};
use rand::rngs::OsRng;
use sha2::{Digest, Sha256};

use crate::errors::{LpeError, Result};

/// Compute BLAKE3 hash of concatenated byte slices
pub fn blake3_hex(parts: &[&[u8]]) -> String {
    let mut hasher = Blake3Hasher::new();
    for part in parts {
        hasher.update(part);
    }
    hex_encode(hasher.finalize().as_bytes())
}

/// Compute SHA256 hash
pub fn sha256_hex(data: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(data);
    hex_encode(hasher.finalize())
}

/// Generate a new Ed25519 signing key
pub fn new_signing_key() -> SigningKey {
    SigningKey::generate(&mut OsRng)
}

/// Sign a message with Ed25519
pub fn sign(signing_key: &SigningKey, message: &[u8]) -> String {
    let signature = signing_key.sign(message);
    hex_encode(signature.to_bytes())
}

/// Verify an Ed25519 signature
pub fn verify(pubkey_hex: &str, message: &[u8], signature_hex: &str) -> Result<()> {
    let pubkey_bytes = hex_decode(pubkey_hex)?;
    let sig_bytes = hex_decode(signature_hex)?;

    let verifying_key = VerifyingKey::from_bytes(
        pubkey_bytes
            .as_slice()
            .try_into()
            .map_err(|_| LpeError::SignatureVerificationFailed)?,
    )?;

    let signature = Signature::from_bytes(
        sig_bytes
            .as_slice()
            .try_into()
            .map_err(|_| LpeError::SignatureVerificationFailed)?,
    );

    verifying_key
        .verify(message, &signature)
        .map_err(|_| LpeError::SignatureVerificationFailed)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_blake3() {
        let hash = blake3_hex(&[b"hello", b"world"]);
        assert_eq!(hash.len(), 64); // 32 bytes = 64 hex chars
    }

    #[test]
    fn test_sha256() {
        let hash = sha256_hex(b"test");
        assert_eq!(hash.len(), 64);
    }

    #[test]
    fn test_sign_verify() {
        let sk = new_signing_key();
        let message = b"test message";
        let sig = sign(&sk, message);
        let pk = hex_encode(sk.verifying_key().to_bytes());

        assert!(verify(&pk, message, &sig).is_ok());
        assert!(verify(&pk, b"wrong message", &sig).is_err());
    }
}
