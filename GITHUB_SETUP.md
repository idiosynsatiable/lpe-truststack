# GitHub Setup Instructions

This guide will help you set up the LPE-TrustStack repository on GitHub with full automation, branch protection, and CI/CD trust gates.

## Prerequisites

- GitHub CLI (`gh`) installed and authenticated
- Repository owner/admin access
- Stripe account (for billing integration)
- OIDC provider configured (optional, for PaaSN authentication)

## Quick Setup

### 1. Authenticate with GitHub CLI

```bash
gh auth login
```

Follow the prompts to authenticate.

### 2. Set Repository Variables

```bash
# Set your GitHub username or organization
OWNER="YOUR_OWNER_OR_ORG"
REPO="lpe-truststack"
```

### 3. Create Required Secrets

These secrets are used by the services and CI/CD workflows:

```bash
# Stripe secrets (for billing service)
gh secret set STRIPE_SECRET_KEY -R "$OWNER/$REPO" --body "sk_live_..."
gh secret set STRIPE_WEBHOOK_SECRET -R "$OWNER/$REPO" --body "whsec_..."

# OIDC secrets (for PaaSN authentication - optional)
gh secret set OIDC_CLIENT_ID -R "$OWNER/$REPO" --body "your_client_id"
gh secret set OIDC_CLIENT_SECRET -R "$OWNER/$REPO" --body "your_client_secret"
gh secret set OIDC_ISSUER -R "$OWNER/$REPO" --body "https://your-oidc-provider.com"

# License signing key (generate with: openssl rand -hex 32)
gh secret set LICENSE_SIGNING_SEED_HEX -R "$OWNER/$REPO" --body "$(openssl rand -hex 32)"
```

### 4. Set Repository Variables

```bash
# Risk score threshold for trust-gate workflow
# Deployments with risk scores above this will be blocked
gh variable set MAX_RISK_SCORE -R "$OWNER/$REPO" --body "40"

# Risk score threshold for CI (can be higher than deployment threshold)
gh variable set RISK_SCORE_THRESHOLD -R "$OWNER/$REPO" --body "70"
```

### 5. Enable Branch Protection

This ensures that all changes go through the trust-gate workflow:

```bash
gh api -X PUT "repos/$OWNER/$REPO/branches/main/protection" \
  -f required_status_checks.strict=true \
  -f required_status_checks.contexts[]="trust-gate" \
  -f enforce_admins=true \
  -f required_pull_request_reviews.required_approving_review_count=1 \
  -f required_linear_history=true \
  -f allow_force_pushes=false \
  -f allow_deletions=false
```

## Automated Setup (One Command)

Alternatively, use the bootstrap script:

```bash
cd lpe-truststack
./scripts/bootstrap_repo.sh
```

This script will:
1. Create the GitHub repository
2. Configure secrets and variables
3. Enable branch protection
4. Push the code
5. Trigger the first trust-gate workflow

## Verifying Setup

### 1. Check Secrets

```bash
gh secret list -R "$OWNER/$REPO"
```

You should see:
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET
- OIDC_CLIENT_ID (optional)
- OIDC_CLIENT_SECRET (optional)
- OIDC_ISSUER (optional)
- LICENSE_SIGNING_SEED_HEX

### 2. Check Variables

```bash
gh variable list -R "$OWNER/$REPO"
```

You should see:
- MAX_RISK_SCORE
- RISK_SCORE_THRESHOLD

### 3. Check Branch Protection

```bash
gh api "repos/$OWNER/$REPO/branches/main/protection" | jq
```

Verify that:
- `required_status_checks.contexts` includes "trust-gate"
- `enforce_admins` is true
- `required_pull_request_reviews.required_approving_review_count` is 1

### 4. Trigger First Workflow

```bash
# Push a commit to trigger trust-gate
git commit --allow-empty -m "Test trust-gate workflow"
git push origin main
```

Check the workflow run:

```bash
gh run list -R "$OWNER/$REPO" --workflow=trust-gate
```

## Workflows

### trust-gate

**Trigger**: Push to main/develop, Pull requests to main

**Purpose**: Verify provenance chain, enforce risk thresholds, run tests

**Required checks**:
- Build Rust components
- Build Node.js services
- Create provenance record
- Verify chain integrity
- Calculate risk score
- Enforce risk threshold

**Status**: This workflow MUST pass before merging to main.

### release-evidence

**Trigger**: Release published

**Purpose**: Generate SOC2 evidence bundle for releases

**Artifacts**:
- Provenance chain (JSONL)
- SOC2 evidence bundle (ZIP)
- LPE database (SQLite)
- Evidence manifest (JSON)

## Troubleshooting

### Workflow Fails on First Run

If the trust-gate workflow fails on the first run, it's likely because:

1. **Missing secrets**: Ensure all required secrets are set
2. **Service dependencies**: The risk engine needs to build successfully
3. **SQLite issues**: Ensure the runner has SQLite installed

Check the workflow logs:

```bash
gh run view --log
```

### Branch Protection Prevents Push

If you can't push directly to main:

1. Create a feature branch:
   ```bash
   git checkout -b feature/my-change
   git push origin feature/my-change
   ```

2. Create a pull request:
   ```bash
   gh pr create --title "My Change" --body "Description"
   ```

3. Wait for trust-gate to pass, then merge

### Risk Score Too High

If the risk score exceeds the threshold:

1. Check the risk factors in the workflow output
2. Address the issues (vulnerabilities, missing signatures, etc.)
3. Adjust the threshold if appropriate:
   ```bash
   gh variable set MAX_RISK_SCORE -R "$OWNER/$REPO" --body "50"
   ```

## Next Steps

After setup:

1. **Deploy Services**: Use Docker or Kubernetes manifests in `deployments/`
2. **Configure Stripe**: Set up products and webhooks
3. **Deploy Portal**: The Next.js portal in `web/` can be deployed to Vercel
4. **Create Policies**: Add your own policies in `examples/policies/`
5. **Generate Events**: Start creating provenance records

## Security Best Practices

1. **Rotate secrets regularly**: Especially the license signing key
2. **Use separate keys for dev/prod**: Don't reuse production keys in development
3. **Monitor workflow runs**: Set up notifications for failed trust-gate runs
4. **Review risk scores**: Investigate any sudden increases in risk scores
5. **Audit provenance chains**: Regularly verify chain integrity

## Support

For issues or questions:
- Review the documentation in `docs/`
- Check the runbooks in `docs/RUNBOOK_*.md`
- Consult the operator playbook in `docs/OPERATOR_PLAYBOOK.md`

---

**Remember**: The trust-gate workflow is your first line of defense. Never bypass it.
