_# Runbook: License Signing Key Rotation

This runbook details the procedure for rotating the Ed25519 license signing key used by the **Billing Service**. This is a critical security procedure that should be performed on a regular schedule (e.g., annually) and immediately upon any suspected compromise.

## 1. Preparation

**Trigger**: This runbook is triggered either by a scheduled maintenance window or an active security incident.

**Personnel**: Requires at least two authorized personnel: an **Operator** to perform the steps and a **Verifier** to confirm them.

**Tools**: Access to the production environment, the secret management system (e.g., HashiCorp Vault, AWS KMS), and the `lpe-cli` tool.

## 2. Execution

### Step 2.1: Generate New Key Material

The Operator generates a new 32-byte (256-bit) seed for the Ed25519 key.

```bash
# Generate a new key seed and encode it as hex
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Output**: A 64-character hex string. This is your new `LICENSE_SIGNING_SEED_HEX`.

### Step 2.2: Update Secret in Vault/KMS

The Operator updates the `LICENSE_SIGNING_SEED_HEX` secret in the production secret management system. The old key should be archived and tagged with a deprecation date, not deleted.

### Step 2.3: Deploy New Public Key

The Operator derives the new public key from the new seed. This can be done by temporarily starting the billing service with the new seed and retrieving the public key from its logs or an admin endpoint.

The new public key (`LICENSE_PUBKEY_B64`) must be deployed to all services that verify licenses, primarily the **PaaSN Service**. This is typically done by updating their environment variables and restarting the services.

### Step 2.4: Re-issue Active Licenses

The Operator runs a script to re-issue all currently active licenses. This script will:
1.  Fetch all active organizations from the billing database.
2.  For each organization, generate a new license token using the **new** signing key.
3.  Make the new license available via the `/org/:org_id/license` endpoint.

## 3. Verification

### Step 3.1: Verify Service Health

The Verifier confirms that the Billing and PaaSN services are running and healthy after their restarts.

### Step 3.2: Verify New License Signature

The Verifier fetches a license for a test organization and uses a separate tool (or the PaaSN's verification logic) to confirm that the license is valid and signed by the **new** public key.

### Step 3.3: Record Provenance of Rotation

The Operator creates a signed provenance record for the key rotation event itself using the `lpe-cli`.

```bash
# context.json
{
  "user_id": "operator@example.com",
  "tool": "lpe-cli@0.1.0",
  "command": "key rotation",
  "tags": ["key_rotation", "security"]
}

# Create a dummy file for the record
echo "Rotated LICENSE_SIGNING_SEED_HEX on $(date)" > rotation_evidence.txt

# Sign the record
cargo run --release -- sign \
  --file rotation_evidence.txt \
  --context-json context.json \
  --sign
```

This creates an immutable, auditable record of the security operation.

## 4. Rollback

If any step in the verification process fails, a rollback is initiated.

1.  **Revert Secret**: The `LICENSE_SIGNING_SEED_HEX` in the secret manager is reverted to the previous version.
2.  **Revert Public Key**: The `LICENSE_PUBKEY_B64` environment variable in the PaaSN service is reverted to the old public key.
3.  **Restart Services**: The Billing and PaaSN services are restarted.
4.  **Diagnose Failure**: The team investigates the root cause of the failure before attempting the rotation again.
