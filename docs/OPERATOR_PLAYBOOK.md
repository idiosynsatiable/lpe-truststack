# LPE-TrustStack Operator Playbook

**Version**: 1.0  
**Last Updated**: January 11, 2026  
**Author**: Manus AI

This playbook provides step-by-step operational procedures for common scenarios encountered when running the LPE-TrustStack system. Each scenario includes diagnostic commands, resolution steps, and verification procedures.

---

## Table of Contents

1. [Stripe Webhook Failures](#stripe-webhook-failures)
2. [License Verification Failures](#license-verification-failures)
3. [Provenance Chain Breaks](#provenance-chain-breaks)
4. [PaaSN Policy Gate Denials](#paasn-policy-gate-denials)
5. [Service Health Degradation](#service-health-degradation)
6. [Database Connection Issues](#database-connection-issues)
7. [High Risk Score Alerts](#high-risk-score-alerts)
8. [Audit Pack Generation Failures](#audit-pack-generation-failures)
9. [Key Rotation Emergencies](#key-rotation-emergencies)
10. [Backup and Restore Procedures](#backup-and-restore-procedures)

---

## Stripe Webhook Failures

### Symptoms

- Billing service logs show webhook signature verification failures
- Subscription status not updating in database
- License entitlements not reflecting current Stripe subscription

### Diagnostic Commands

```bash
# Check billing service logs
kubectl logs -n lpe-truststack deployment/billing --tail=100 | grep "webhook"

# Verify webhook secret is configured
kubectl get secret lpe-secrets -n lpe-truststack -o jsonpath='{.data.STRIPE_WEBHOOK_SECRET}' | base64 -d

# Check webhook event history in database
sqlite3 /path/to/billing.sqlite "SELECT * FROM webhook_events ORDER BY received_at DESC LIMIT 10;"
```

### Resolution Steps

**Step 1: Verify Webhook Secret**

The most common cause of webhook failures is a mismatch between the webhook secret configured in Stripe and the one stored in your environment.

1. Log in to the Stripe Dashboard
2. Navigate to **Developers** → **Webhooks**
3. Click on your webhook endpoint
4. Click **Reveal** next to the signing secret
5. Compare this value with your `STRIPE_WEBHOOK_SECRET` environment variable

**Step 2: Update Secret if Mismatched**

```bash
# Update the secret in Kubernetes
kubectl create secret generic lpe-secrets \
  --from-literal=STRIPE_WEBHOOK_SECRET='whsec_...' \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart the billing service
kubectl rollout restart deployment/billing -n lpe-truststack
```

**Step 3: Test Webhook Delivery**

```bash
# Use Stripe CLI to send a test webhook
stripe trigger customer.subscription.updated

# Check logs for successful processing
kubectl logs -n lpe-truststack deployment/billing --tail=50 | grep "ok: true"
```

**Step 4: Handle Missed Events**

If events were missed during the outage, you can replay them:

```bash
# List recent events
stripe events list --limit 20

# Resend a specific event
stripe events resend evt_...
```

### Verification

- Webhook events appear in the `webhook_events` table
- Subscription status updates in the `orgs` table
- License tokens reflect current entitlements

### Escalation

If webhook failures persist after secret verification, contact Stripe support and provide:
- Webhook endpoint URL
- Sample failing event ID
- Billing service logs

---

## License Verification Failures

### Symptoms

- PaaSN service denies requests with "invalid license" errors
- License token signature verification fails
- Entitlement checks fail despite valid subscription

### Diagnostic Commands

```bash
# Check PaaSN logs for license errors
kubectl logs -n lpe-truststack deployment/paasn --tail=100 | grep "license"

# Verify license public key is configured
kubectl get configmap lpe-config -n lpe-truststack -o jsonpath='{.data.LICENSE_PUBKEY_B64}'

# Test license verification manually
curl -X POST http://localhost:8788/api/v1/verify-license \
  -H "Content-Type: application/json" \
  -d @license-token.json
```

### Resolution Steps

**Step 1: Verify License Token Format**

Ensure the license token has all required fields:

```json
{
  "v": 1,
  "org_id": "your-org",
  "plan": "pro",
  "seats": 5,
  "features": {
    "paasn": true,
    "audit_engine": false,
    "risk_engine": false,
    "retention_days": 90
  },
  "issued_at": "2026-01-11T00:00:00Z",
  "expires_at": "2026-02-11T00:00:00Z"
}
```

**Step 2: Check License Expiration**

```bash
# Extract expiration date from license
cat license-token.json | jq -r '.expires_at'

# Compare with current date
date -u +"%Y-%m-%dT%H:%M:%SZ"
```

If the license is expired, download a new one from the portal at `/licenses`.

**Step 3: Verify Public Key Matches**

The public key used by PaaSN must match the key used by the billing service to sign licenses.

```bash
# Get public key from billing service
curl http://localhost:8787/api/v1/pubkey

# Compare with PaaSN configuration
kubectl get configmap lpe-config -n lpe-truststack -o jsonpath='{.data.LICENSE_PUBKEY_B64}'
```

If they don't match, update the PaaSN configuration:

```bash
# Update the config map
kubectl create configmap lpe-config \
  --from-literal=LICENSE_PUBKEY_B64='...' \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart PaaSN
kubectl rollout restart deployment/paasn -n lpe-truststack
```

**Step 4: Re-issue License**

If the license is corrupted or the signature is invalid, re-issue it:

```bash
# Call the billing service to generate a new license
curl http://localhost:8787/org/your-org-id/license > new-license.json

# Deploy the new license to PaaSN nodes
scp new-license.json paasn-node:/etc/lpe/license.json
```

### Verification

- PaaSN accepts requests with the new license
- Entitlement checks pass
- No license-related errors in logs

### Escalation

If license verification continues to fail, check:
- Clock skew between billing and PaaSN services (use NTP)
- Encoding issues (ensure base64 is standard, not URL-safe)
- Network connectivity between services

---

## Provenance Chain Breaks

### Symptoms

- `lpe-daemon` reports chain verification failures
- `lpe-cli verify` command fails
- Alerts triggered for tampered records

### Diagnostic Commands

```bash
# Run offline verification
lpe-cli --db sqlite:///data/lpe.db verify

# Check daemon logs
kubectl logs -n lpe-truststack deployment/lpe-daemon --tail=100

# Inspect the chain manually
sqlite3 /data/lpe.db "SELECT id, record_hash, prev_hash, created_at FROM records ORDER BY id DESC LIMIT 10;"
```

### Resolution Steps

**Step 1: Identify the Break Point**

The verification output will indicate which record failed. Note the record ID.

```bash
# Get details of the failing record
sqlite3 /data/lpe.db "SELECT * FROM records WHERE id = <failing_id>;"
```

**Step 2: Determine the Cause**

Common causes of chain breaks:

1. **Tampering**: Someone modified a record directly in the database
2. **Corruption**: Disk or database corruption
3. **Replay Attack**: An old record was inserted out of order

Check the `prev_hash` field of the failing record. It should match the `record_hash` of the previous record.

**Step 3: Isolate the Affected Node**

If tampering is suspected, immediately isolate the affected node from the network to prevent further damage.

```bash
# Stop the LPE daemon
kubectl scale deployment lpe-daemon --replicas=0 -n lpe-truststack

# Block network access (example for AWS)
aws ec2 modify-instance-attribute \
  --instance-id i-... \
  --groups sg-isolated
```

**Step 4: Restore from Backup**

Follow the [Disaster Recovery Runbook](RUNBOOK_DISASTER_RECOVERY.md) to restore the database from the last known-good backup.

```bash
# Identify the last verified backup
ls -lt /backups/lpe/ | head -5

# Restore the backup
cp /backups/lpe/lpe-2026-01-10.db /data/lpe.db

# Verify the restored chain
lpe-cli --db sqlite:///data/lpe.db verify
```

**Step 5: Investigate the Incident**

Create a signed provenance record of the incident itself:

```bash
cat > incident-context.json <<EOF
{
  "user_id": "operator",
  "tool": "incident-response",
  "incident_id": "INC-2026-001",
  "tags": ["security", "chain-break", "restoration"]
}
EOF

echo "Chain break detected and restored from backup" > incident-evidence.txt

lpe-cli --db sqlite:///data/lpe.db sign \
  --file incident-evidence.txt \
  --context-json incident-context.json \
  --sign
```

### Verification

- Chain verification passes
- Daemon resumes normal operation
- No further alerts

### Escalation

If the chain break cannot be resolved by restoring from backup:
1. Engage the security team immediately
2. Follow the [Incident Response Runbook](RUNBOOK_INCIDENT_RESPONSE.md)
3. Preserve all evidence (disk snapshots, logs, database dumps)

---

## PaaSN Policy Gate Denials

### Symptoms

- Records are being denied by the PaaSN policy gate
- High volume of denial logs
- Legitimate records are being rejected

### Diagnostic Commands

```bash
# Check PaaSN denial logs
kubectl logs -n lpe-truststack deployment/paasn --tail=100 | grep "denied"

# View current policy configuration
curl http://localhost:8788/api/v1/policy

# Test a specific record against the policy
curl -X POST http://localhost:8788/api/v1/gate \
  -H "Content-Type: application/json" \
  -d @test-record.json
```

### Resolution Steps

**Step 1: Identify the Denial Reason**

The denial log will include a `reason` field. Common reasons:

- `missing_signature`: Record is not signed
- `missing_context_field`: Required context field is absent
- `pattern_denied`: Record matches a deny pattern
- `missing_input_provenance`: No input provenance provided

**Step 2: Validate the Policy**

Review the policy configuration to ensure it's correct:

```bash
# Export the current policy
curl http://localhost:8788/api/v1/policy > current-policy.json

# Review the policy rules
cat current-policy.json | jq '.rules'
```

**Step 3: Adjust the Policy (if needed)**

If the policy is too restrictive, update it:

```json
{
  "policy_id": "default",
  "version": "1.1",
  "rules": [
    {
      "type": "require_signature",
      "enabled": true,
      "trusted_keys": ["pk_..."]
    },
    {
      "type": "require_context_field",
      "enabled": true,
      "field": "user_id"
    }
  ]
}
```

```bash
# Update the policy
curl -X PUT http://localhost:8788/api/v1/policy \
  -H "Content-Type: application/json" \
  -d @updated-policy.json

# Restart PaaSN to apply changes
kubectl rollout restart deployment/paasn -n lpe-truststack
```

**Step 4: Fix the Records**

If the records are malformed, fix them at the source:

```bash
# Example: Add missing context field
cat > fixed-context.json <<EOF
{
  "user_id": "required-user",
  "tool": "my-tool",
  "tags": ["production"]
}
EOF

# Re-create the record with the correct context
lpe-cli --db sqlite:///data/lpe.db sign \
  --file artifact.txt \
  --context-json fixed-context.json \
  --sign
```

### Verification

- Records are accepted by the policy gate
- Denial rate returns to baseline
- No false positives

### Escalation

If denials persist despite policy adjustments:
1. Review the PaaSN logs for unexpected errors
2. Check for network issues between the client and PaaSN
3. Verify the license includes the `paasn` feature

---

## Service Health Degradation

### Symptoms

- Services are slow to respond
- High CPU or memory usage
- Intermittent timeouts

### Diagnostic Commands

```bash
# Check pod status
kubectl get pods -n lpe-truststack

# View resource usage
kubectl top pods -n lpe-truststack

# Check service logs for errors
kubectl logs -n lpe-truststack deployment/<service-name> --tail=100

# Test service endpoints
curl http://localhost:8788/health  # PaaSN
curl http://localhost:8789/health  # Audit Engine
curl http://localhost:8790/health  # Risk Engine
curl http://localhost:8787/health  # Billing
```

### Resolution Steps

**Step 1: Identify the Bottleneck**

Review resource usage to identify the constrained resource (CPU, memory, disk I/O, network).

```bash
# Detailed resource usage
kubectl describe pod <pod-name> -n lpe-truststack

# Check node resources
kubectl top nodes
```

**Step 2: Scale Up (Temporary Fix)**

If the service is under heavy load, scale up temporarily:

```bash
# Increase replicas
kubectl scale deployment/<service-name> --replicas=3 -n lpe-truststack

# Increase resource limits (edit deployment)
kubectl edit deployment/<service-name> -n lpe-truststack
```

**Step 3: Investigate Root Cause**

Common causes of degradation:

1. **Database Lock Contention**: Check for long-running queries
2. **Memory Leak**: Review application logs for OOM errors
3. **Network Latency**: Test connectivity between services
4. **Disk Full**: Check disk usage on nodes

**Step 4: Apply Permanent Fix**

Based on the root cause:

- **Database**: Optimize queries, add indexes, increase connection pool
- **Memory**: Fix memory leaks, increase limits, enable garbage collection tuning
- **Network**: Optimize service mesh configuration, reduce payload sizes
- **Disk**: Increase volume size, implement log rotation

### Verification

- Service response times return to normal
- Resource usage is within acceptable limits
- No errors in logs

### Escalation

If degradation persists:
1. Collect diagnostic bundle (logs, metrics, traces)
2. Engage the platform team
3. Consider rolling back recent changes

---

## Database Connection Issues

### Symptoms

- Services cannot connect to the database
- "Connection refused" or "Connection timeout" errors
- Database queries hang indefinitely

### Diagnostic Commands

```bash
# Test database connectivity
mysql -h <db-host> -u <user> -p<password> -e "SELECT 1;"

# Check database service status
kubectl get svc -n lpe-truststack | grep database

# View database logs
kubectl logs -n lpe-truststack statefulset/database --tail=100

# Check connection pool status (application logs)
kubectl logs -n lpe-truststack deployment/<service-name> | grep "connection"
```

### Resolution Steps

**Step 1: Verify Database is Running**

```bash
# Check database pod status
kubectl get pods -n lpe-truststack -l app=database

# If not running, restart it
kubectl rollout restart statefulset/database -n lpe-truststack
```

**Step 2: Check Network Connectivity**

```bash
# Test connectivity from a service pod
kubectl exec -it deployment/<service-name> -n lpe-truststack -- \
  nc -zv <db-host> 3306
```

**Step 3: Verify Credentials**

```bash
# Check database credentials in secrets
kubectl get secret lpe-secrets -n lpe-truststack -o jsonpath='{.data.DATABASE_URL}' | base64 -d
```

**Step 4: Check Connection Pool Settings**

If the database is running but connections are exhausted:

```bash
# Check max connections
mysql -h <db-host> -u <user> -p<password> -e "SHOW VARIABLES LIKE 'max_connections';"

# Check current connections
mysql -h <db-host> -u <user> -p<password> -e "SHOW PROCESSLIST;"
```

Increase the connection pool size or max connections if needed.

### Verification

- Services can connect to the database
- Queries execute successfully
- No connection errors in logs

### Escalation

If connection issues persist:
1. Check for network policies blocking traffic
2. Review database firewall rules
3. Engage the database administrator

---

## High Risk Score Alerts

### Symptoms

- CI/CD pipeline fails due to high risk score
- Risk Engine reports scores above threshold
- Artifacts are flagged as high-risk

### Diagnostic Commands

```bash
# Check CI/CD logs for risk score
gh run view <run-id> --log | grep "Risk Score"

# Calculate risk score manually
curl -X POST http://localhost:8790/api/v1/score \
  -H "Content-Type: application/json" \
  -d '{
    "artifact_hash": "...",
    "has_signature": true,
    "chain_verified": true,
    "policy_compliant": true,
    "vulnerability_count": 0,
    "days_since_last_update": 0,
    "test_coverage": 85,
    "dependency_count": 50,
    "critical_cve_count": 0,
    "signer_trusted": true
  }'
```

### Resolution Steps

**Step 1: Identify the Risk Factors**

The Risk Engine uses 9 weighted factors. Review each one:

| Factor | Weight | Description |
|--------|--------|-------------|
| `has_signature` | 20 | Record is signed |
| `chain_verified` | 20 | Chain integrity verified |
| `policy_compliant` | 15 | Passes policy gate |
| `vulnerability_count` | 15 | Number of known vulnerabilities |
| `days_since_last_update` | 10 | Freshness of dependencies |
| `test_coverage` | 10 | Percentage of code covered by tests |
| `dependency_count` | 5 | Number of dependencies |
| `critical_cve_count` | 15 | Number of critical CVEs |
| `signer_trusted` | 10 | Signer is in trusted list |

**Step 2: Address the Highest-Impact Factors**

Focus on factors with the highest weight:

1. **Missing Signature** (20 points): Sign the record
2. **Chain Not Verified** (20 points): Run `lpe-cli verify`
3. **Vulnerabilities** (15 points): Patch dependencies
4. **Critical CVEs** (15 points): Upgrade affected packages
5. **Policy Non-Compliance** (15 points): Fix policy violations

**Step 3: Re-run the Risk Calculation**

After addressing the issues, re-calculate the risk score:

```bash
# Trigger a new CI/CD run
git commit --allow-empty -m "Re-trigger risk calculation"
git push
```

**Step 4: Adjust the Threshold (if appropriate)**

If the threshold is too strict, adjust it:

```bash
# Update the threshold in GitHub variables
gh variable set RISK_SCORE_THRESHOLD --body "80"
```

**Note**: Only adjust the threshold if you have a documented risk acceptance from leadership.

### Verification

- Risk score is below the threshold
- CI/CD pipeline passes
- Artifact is approved for deployment

### Escalation

If the risk score cannot be reduced:
1. Document the risk factors
2. Obtain risk acceptance from the security team
3. Create a remediation plan with deadlines

---

## Audit Pack Generation Failures

### Symptoms

- Audit Engine fails to generate evidence bundles
- ZIP files are empty or corrupted
- SOC2 mapping is incomplete

### Diagnostic Commands

```bash
# Check Audit Engine logs
kubectl logs -n lpe-truststack deployment/audit-engine --tail=100

# Test bundle generation manually
curl -X POST http://localhost:8789/api/v1/bundle \
  -H "Content-Type: application/json" \
  -d '{
    "org_id": "test-org",
    "start_date": "2026-01-01T00:00:00Z",
    "end_date": "2026-01-11T23:59:59Z"
  }' \
  --output test-bundle.zip

# Verify the bundle contents
unzip -l test-bundle.zip
```

### Resolution Steps

**Step 1: Verify Input Parameters**

Ensure the date range and org_id are valid:

```bash
# Check for records in the date range
sqlite3 /data/lpe.db "SELECT COUNT(*) FROM records WHERE created_at BETWEEN '2026-01-01' AND '2026-01-11';"
```

**Step 2: Check Disk Space**

Audit packs can be large. Ensure sufficient disk space:

```bash
# Check disk usage
df -h

# Check Audit Engine pod disk usage
kubectl exec -it deployment/audit-engine -n lpe-truststack -- df -h
```

**Step 3: Review SOC2 Mapping Configuration**

The Audit Engine maps records to SOC2 criteria based on tags. Verify the mapping:

```bash
# View the mapping configuration
curl http://localhost:8789/api/v1/mapping
```

**Step 4: Re-generate with Verbose Logging**

```bash
# Enable debug logging
kubectl set env deployment/audit-engine LOG_LEVEL=debug -n lpe-truststack

# Re-generate the bundle
curl -X POST http://localhost:8789/api/v1/bundle \
  -H "Content-Type: application/json" \
  -d '{"org_id": "test-org", "start_date": "2026-01-01T00:00:00Z", "end_date": "2026-01-11T23:59:59Z"}' \
  --output test-bundle.zip

# Review logs
kubectl logs -n lpe-truststack deployment/audit-engine --tail=200
```

### Verification

- Bundle is generated successfully
- ZIP file contains records.jsonl, manifest.json, and root_hash.txt
- SOC2 mapping is complete

### Escalation

If bundle generation continues to fail:
1. Check for database connectivity issues
2. Review application code for bugs
3. Engage the development team

---

## Key Rotation Emergencies

### Symptoms

- Suspected key compromise
- Key rotation is required immediately
- License tokens need to be re-issued urgently

### Diagnostic Commands

```bash
# Check current key
curl http://localhost:8787/api/v1/pubkey

# List active licenses
sqlite3 /data/billing.sqlite "SELECT org_id, plan, expires_at FROM orgs WHERE plan != 'free';"
```

### Resolution Steps

Follow the [Key Rotation Runbook](RUNBOOK_KEY_ROTATION.md) with these emergency modifications:

**Step 1: Immediate Revocation**

If the key is compromised, immediately revoke it by updating the public key in PaaSN to a dummy value:

```bash
# Set a dummy public key to block all license verifications
kubectl create configmap lpe-config \
  --from-literal=LICENSE_PUBKEY_B64='REVOKED' \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart PaaSN
kubectl rollout restart deployment/paasn -n lpe-truststack
```

**Step 2: Generate New Key Immediately**

```bash
# Generate a new seed
NEW_SEED=$(openssl rand -hex 32)

# Update the billing service secret
kubectl create secret generic lpe-secrets \
  --from-literal=LICENSE_SIGNING_SEED_HEX="$NEW_SEED" \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart billing service
kubectl rollout restart deployment/billing -n lpe-truststack
```

**Step 3: Derive and Deploy New Public Key**

```bash
# Get the new public key from billing service
NEW_PUBKEY=$(curl http://localhost:8787/api/v1/pubkey)

# Update PaaSN configuration
kubectl create configmap lpe-config \
  --from-literal=LICENSE_PUBKEY_B64="$NEW_PUBKEY" \
  --dry-run=client -o yaml | kubectl apply -f -

# Restart PaaSN
kubectl rollout restart deployment/paasn -n lpe-truststack
```

**Step 4: Re-issue All Licenses**

```bash
# Script to re-issue all licenses
for org_id in $(sqlite3 /data/billing.sqlite "SELECT org_id FROM orgs WHERE plan != 'free';"); do
  curl http://localhost:8787/org/$org_id/license > /tmp/$org_id-license.json
  echo "Re-issued license for $org_id"
done
```

**Step 5: Notify Customers**

Send an email to all affected customers with:
- Explanation of the key rotation
- Link to download new license
- Instructions for updating PaaSN nodes

### Verification

- New licenses are signed with the new key
- PaaSN accepts the new licenses
- Old licenses are rejected

### Escalation

After the emergency rotation:
1. Conduct a security investigation to determine how the key was compromised
2. Review access logs for unauthorized access
3. Update security procedures to prevent future compromises

---

## Backup and Restore Procedures

### Symptoms

- Need to restore from backup after data loss
- Scheduled backup verification
- Disaster recovery drill

### Diagnostic Commands

```bash
# List available backups
ls -lt /backups/lpe/

# Check backup size
du -h /backups/lpe/lpe-2026-01-11.db

# Verify backup integrity
sqlite3 /backups/lpe/lpe-2026-01-11.db "PRAGMA integrity_check;"
```

### Resolution Steps

**Step 1: Identify the Correct Backup**

Choose the most recent backup that passed verification:

```bash
# List backups with verification status
cat /backups/lpe/verification-log.txt | tail -10
```

**Step 2: Stop the LPE Daemon**

```bash
# Scale down the daemon
kubectl scale deployment lpe-daemon --replicas=0 -n lpe-truststack
```

**Step 3: Restore the Database**

```bash
# Backup the current (corrupted) database
cp /data/lpe.db /data/lpe.db.corrupted

# Restore from backup
cp /backups/lpe/lpe-2026-01-11.db /data/lpe.db
```

**Step 4: Verify the Restored Chain**

```bash
# Run offline verification
lpe-cli --db sqlite:///data/lpe.db verify

# Check record count
sqlite3 /data/lpe.db "SELECT COUNT(*) FROM records;"
```

**Step 5: Restart Services**

```bash
# Scale up the daemon
kubectl scale deployment lpe-daemon --replicas=1 -n lpe-truststack

# Verify daemon is healthy
kubectl logs -n lpe-truststack deployment/lpe-daemon --tail=50
```

### Verification

- Chain verification passes
- Record count matches expectations
- Services are operational

### Escalation

If the restore fails:
1. Try the next oldest backup
2. Check for filesystem corruption
3. Engage the storage team

---

## Emergency Contacts

| Role | Contact | Availability |
|------|---------|--------------|
| **On-Call Engineer** | oncall@example.com | 24/7 |
| **Security Team** | security@example.com | Business hours |
| **Database Admin** | dba@example.com | Business hours |
| **Platform Team** | platform@example.com | 24/7 |

---

## Appendix: Common Error Codes

| Code | Service | Meaning | Resolution |
|------|---------|---------|------------|
| `E001` | LPE Core | Chain verification failed | See [Provenance Chain Breaks](#provenance-chain-breaks) |
| `E002` | PaaSN | License verification failed | See [License Verification Failures](#license-verification-failures) |
| `E003` | PaaSN | Policy denial | See [PaaSN Policy Gate Denials](#paasn-policy-gate-denials) |
| `E004` | Billing | Webhook signature invalid | See [Stripe Webhook Failures](#stripe-webhook-failures) |
| `E005` | Audit Engine | Bundle generation failed | See [Audit Pack Generation Failures](#audit-pack-generation-failures) |
| `E006` | Risk Engine | Risk score above threshold | See [High Risk Score Alerts](#high-risk-score-alerts) |

---

**Document Control**

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-01-11 | Manus AI | Initial release |
