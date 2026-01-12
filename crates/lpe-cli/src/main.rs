use anyhow::{Context as AnyhowContext, Result};
use clap::{Parser, Subcommand};
use ed25519_dalek::SigningKey;
use lpe_core::{Context, Store};
use std::{fs, path::PathBuf};

#[derive(Parser)]
#[command(name = "lpe", version, about = "Local Provenance Engine CLI")]
struct Cli {
    /// SQLite URL, e.g. sqlite://./lpe.db
    #[arg(long, default_value = "sqlite://./lpe.db")]
    db: String,

    #[command(subcommand)]
    cmd: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Initialize DB schema (runs migrations)
    Init,

    /// Create a provenance record for a file (optionally signed)
    Sign {
        /// Path to artifact file
        #[arg(long)]
        file: PathBuf,

        /// Artifact name override (defaults to filename)
        #[arg(long)]
        name: Option<String>,

        /// MIME type, e.g. image/png
        #[arg(long)]
        mime: Option<String>,

        /// Context JSON file path (required); see docs.
        #[arg(long)]
        context_json: PathBuf,

        /// Optional notes
        #[arg(long)]
        notes: Option<String>,

        /// Sign with a generated ephemeral key (prints pubkey + signature)
        #[arg(long, default_value_t = false)]
        sign: bool,
    },

    /// Verify entire chain in DB (offline)
    Verify,

    /// Export records to JSONL (audit bundle)
    Export {
        #[arg(long)]
        out: PathBuf,
    },
}

const MIGRATION_SQL: &str = include_str!("../../lpe-core/migrations/001_init.sql");

#[tokio::main]
async fn main() -> Result<()> {
    let cli = Cli::parse();
    let store = Store::connect(&cli.db).await?;

    match cli.cmd {
        Commands::Init => {
            run_migration(store.pool()).await?;
            println!("OK: initialized DB schema");
        }
        Commands::Sign {
            file,
            name,
            mime,
            context_json,
            notes,
            sign,
        } => {
            let bytes = fs::read(&file).with_context(|| format!("read file: {}", file.display()))?;
            let ctx_str = fs::read_to_string(&context_json)
                .with_context(|| format!("read context json: {}", context_json.display()))?;
            let ctx: Context = serde_json::from_str(&ctx_str).context("parse context json")?;

            let sk_opt: Option<SigningKey> = if sign {
                Some(lpe_core::crypto::new_signing_key())
            } else {
                None
            };
            let sk_ref = sk_opt.as_ref();

            let artifact_name = name.unwrap_or_else(|| {
                file.file_name()
                    .map(|s| s.to_string_lossy().to_string())
                    .unwrap_or_else(|| "artifact".to_string())
            });

            let rec = store
                .create_record(
                    &artifact_name,
                    mime.as_deref(),
                    &bytes,
                    ctx,
                    notes.as_deref(),
                    sk_ref,
                )
                .await?;

            println!("record_hash={}", rec.record_hash);
            if let (Some(pk), Some(sig)) = (rec.signer_pubkey, rec.signature) {
                println!("signer_pubkey={pk}");
                println!("signature={sig}");
            }
        }
        Commands::Verify => {
            let records = store.fetch_all().await?;
            let res = lpe_core::verify::verify_chain(&records)?;
            if res.ok {
                println!("OK: chain verified ({} records)", res.checked);
            } else {
                println!(
                    "FAIL: checked={} error={}",
                    res.checked,
                    res.error.unwrap_or_else(|| "unknown".into())
                );
                std::process::exit(2);
            }
        }
        Commands::Export { out } => {
            let records = store.fetch_all().await?;
            let mut jsonl = String::new();
            for r in records {
                jsonl.push_str(&serde_json::to_string(&r)?);
                jsonl.push('\n');
            }
            fs::write(&out, jsonl).with_context(|| format!("write export: {}", out.display()))?;
            println!("OK: exported JSONL to {}", out.display());
        }
    }

    Ok(())
}

async fn run_migration(pool: &sqlx::SqlitePool) -> Result<()> {
    // Execute multi-statement SQL safely by splitting on ';'
    for stmt in MIGRATION_SQL.split(';') {
        let s = stmt.trim();
        if s.is_empty() {
            continue;
        }
        sqlx::query(s).execute(pool).await?;
    }
    Ok(())
}
