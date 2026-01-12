use anyhow::Result;
use lpe_core::Store;
use std::time::Duration;
use tracing::{error, info};

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt::init();

    let db_url = std::env::var("LPE_DB_URL").unwrap_or_else(|_| "sqlite://./lpe.db".to_string());
    let verify_interval_secs: u64 = std::env::var("LPE_VERIFY_INTERVAL_SECS")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(3600); // Default: 1 hour

    info!("LPE Daemon starting");
    info!("Database: {}", db_url);
    info!("Verify interval: {}s", verify_interval_secs);

    let store = Store::connect(&db_url).await?;

    loop {
        info!("Running chain verification...");
        match store.fetch_all().await {
            Ok(records) => match lpe_core::verify::verify_chain(&records) {
                Ok(result) => {
                    if result.ok {
                        info!("✓ Chain verified: {} records", result.checked);
                    } else {
                        error!(
                            "✗ Chain verification FAILED: checked={}, error={}",
                            result.checked,
                            result.error.unwrap_or_else(|| "unknown".into())
                        );
                        // In production: send alert, write to incident log, etc.
                    }
                }
                Err(e) => {
                    error!("Chain verification error: {}", e);
                }
            },
            Err(e) => {
                error!("Failed to fetch records: {}", e);
            }
        }

        tokio::time::sleep(Duration::from_secs(verify_interval_secs)).await;
    }
}
