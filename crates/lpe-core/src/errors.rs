use thiserror::Error;

#[derive(Error, Debug)]
pub enum LpeError {
    #[error("database error: {0}")]
    Database(#[from] sqlx::Error),

    #[error("serialization error: {0}")]
    Serialization(#[from] serde_json::Error),

    #[error("signature verification failed")]
    SignatureVerificationFailed,

    #[error("chain verification failed: {0}")]
    ChainVerificationFailed(String),

    #[error("invalid record: {0}")]
    InvalidRecord(String),

    #[error("hex decode error: {0}")]
    HexDecode(#[from] hex::FromHexError),

    #[error("ed25519 signature error: {0}")]
    Ed25519(#[from] ed25519_dalek::SignatureError),
}

pub type Result<T> = std::result::Result<T, LpeError>;
