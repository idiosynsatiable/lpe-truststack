# LPE-TrustStack Quick Start Guide

This guide will help you get the LPE-TrustStack system up and running in under 15 minutes.

## Prerequisites

Before you begin, ensure you have the following installed:

-   **Rust** (1.70 or later): [Install Rust](https://www.rust-lang.org/tools/install)
-   **Node.js** (18 or later): [Install Node.js](https://nodejs.org/)
-   **SQLite**: Usually pre-installed on most systems
-   **Git**: For cloning the repository

## Step 1: Build the Rust Components

The Local Provenance Engine (LPE) is written in Rust. You'll need to build it first.

```bash
cd /path/to/lpe-truststack
source "$HOME/.cargo/env"  # Ensure Rust is in your PATH
cargo build --release
```

This will create three binaries:
-   `target/release/lpe-cli`: The command-line interface for the LPE
-   `target/release/lpe-daemon`: The background verification daemon

## Step 2: Initialize the LPE Database

Create a new SQLite database for the LPE and initialize its schema.

```bash
./target/release/lpe-cli --db sqlite://./lpe.db init
```

You should see: `OK: initialized DB schema`

## Step 3: Create Your First Provenance Record

Create a simple text file and a context JSON file.

```bash
echo "Hello, provenance!" > my_artifact.txt

cat > context.json <<EOF
{
  "user_id": "your_username",
  "tool": "echo",
  "tags": ["test", "quickstart"]
}
EOF
```

Now, create a signed provenance record for the artifact:

```bash
./target/release/lpe-cli --db sqlite://./lpe.db sign \
  --file my_artifact.txt \
  --context-json context.json \
  --sign
```

The CLI will output the `record_hash`, `signer_pubkey`, and `signature`. This proves that you created this artifact at this specific time.

## Step 4: Verify the Chain

Verify the integrity of the provenance chain:

```bash
./target/release/lpe-cli --db sqlite://./lpe.db verify
```

You should see: `OK: chain verified (1 records)`

## Step 5: Export the Chain

Export the provenance chain to a JSONL file:

```bash
./target/release/lpe-cli --db sqlite://./lpe.db export --out provenance.jsonl
cat provenance.jsonl
```

This file contains all the provenance records in a portable format.

## Step 6: Run the Services (Optional)

To run the full stack (PaaSN, Audit Engine, Risk Engine, Billing), you'll need to build and start the Node.js services.

### Install Dependencies

```bash
cd services/paasn && npm install && npm run build
cd ../audit-engine && npm install && npm run build
cd ../risk-engine && npm install && npm run build
cd ../billing && npm install && npm run build
```

### Configure Environment Variables

Each service has a `.env.example` file. Copy it to `.env` and fill in the required values.

```bash
cd services/billing
cp .env.example .env
# Edit .env with your Stripe keys and license signing seed
```

### Start the Services

```bash
# In separate terminals:
cd services/paasn && npm start
cd services/audit-engine && npm start
cd services/risk-engine && npm start
cd services/billing && npm start
```

## Step 7: Test the Policy Gate

With the PaaSN service running, you can test the policy gate.

```bash
curl -X POST http://localhost:8788/api/v1/gate \
  -H "Content-Type: application/json" \
  -H "x-org-id: test-org" \
  -d @provenance.jsonl
```

(Note: You'll need to configure a license for `test-org` first. See the billing service README for details.)

## Next Steps

-   **Read the Documentation**: Explore the `docs/` directory for in-depth guides on architecture, threat modeling, and SOC 2 compliance.
-   **Run the Tests**: Execute the integration test suite with `./tests/run_all_tests.sh`.
-   **Deploy to Production**: Follow the deployment guides in `deployments/README.md` to deploy the system using Docker or Kubernetes.

## Troubleshooting

-   **Build Errors**: Ensure you have the latest Rust toolchain and that all dependencies are installed.
-   **Database Locked**: If you see "database is locked" errors, ensure no other process is accessing the SQLite database.
-   **Port Conflicts**: If a service fails to start, check that its port (8787-8790) is not already in use.

For more help, consult the main [README.md](README.md) or open an issue on the project repository.
