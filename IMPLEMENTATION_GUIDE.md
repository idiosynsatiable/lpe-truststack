# LPE-TrustStack Implementation Guide

**Version**: 1.0  
**Date**: January 11, 2026  
**Status**: Foundation Complete, Trust OS Components In Progress

---

## What's Delivered

This package contains the **foundational trust layer** for the LPE-TrustStack Trust Operating System. The core components are production-ready and fully functional.

### ✅ Complete & Production-Ready

1. **LPE Core (Rust)**
   - Append-only BLAKE3 hash chain
   - Ed25519 signature support
   - 12 mandatory event schemas (artifact_signed, policy_versioned, decision_intent, override_granted, ai_generation, ai_deployment, config_change, risk_score_computed, evidence_exported, license_issued, vendor_capsule_generated, incident_event)
   - SQLite storage
   - Offline verification
   - Tamper detection

2. **LPE CLI**
   - `lpe-cli init` - Initialize database
   - `lpe-cli sign` - Create signed provenance records
   - `lpe-cli verify` - Verify chain integrity
   - `lpe-cli export` - Export to JSONL

3. **LPE Daemon**
   - Continuous chain verification (every 5 minutes)
   - Automatic alerting on tampering
   - Background service

4. **Billing Service (Node.js/TypeScript)**
   - Stripe integration (webhooks, customer portal)
   - Ed25519 license token generation
   - Idempotent webhook handling
   - Entitlement management

5. **Portal (Next.js)**
   - Landing page with pricing
   - Organization dashboard
   - License management
   - Key rotation UI

6. **Services (Node.js/TypeScript)**
   - **PaaSN** - Policy gate with 4 rule types
   - **Audit Engine** - SOC2 evidence pack generator
   - **Risk Engine** - Insurance-grade scoring (0-100)

7. **Documentation**
   - Architecture overview
   - Threat model (STRIDE analysis)
   - SOC2 Control Matrix (24 controls mapped)
   - Operator Playbook (10 scenarios)
   - 3 Incident Runbooks (key rotation, incident response, disaster recovery)

8. **Deployment**
   - Docker files for all services
   - Kubernetes manifests
   - Deployment guide

9. **Tests**
   - Tamper detection
   - Signature verification
   - Chain continuity
   - Webhook idempotency

---

## 🚧 In Progress (Trust OS Components)

The following components are specified but need full implementation:

### 1. **trustctl CLI** (Unified Binary)

**Status**: Specification complete, implementation needed

The `trustctl` CLI will replace/extend `lpe-cli` as the single unified interface. See `CLI_SPEC.md` for the complete command surface.

**Commands to implement:**
- Identity & Setup: `init`, `org create`, `org status`
- Provenance: `sign`, `verify`, `chain status`, `chain export`
- Policy: `list`, `apply`, `test`
- Decisions: `decide approve`, `decide override`
- AI: `ai record-generation`, `ai record-deployment`, `ai replay`
- Risk: `risk compute`, `risk history`, `risk export`
- Audit: `audit soc2`, `audit vendor-capsule`, `audit snapshot`, `audit incident`
- Licensing: `license status`, `license verify`

**Implementation approach:**
1. Create `crates/trustctl/` with clap-based CLI
2. Reuse existing LPE core modules
3. Add new modules for policy, decisions, AI operations
4. Build as single static binary

### 2. **Complete API Surface**

**Status**: Specification complete, partial implementation

See `API_SPEC.md` for the complete endpoint surface. Current services (PaaSN, Audit Engine, Risk Engine, Billing) implement some endpoints but need expansion.

**Endpoints to add:**
- `/events` - POST/GET event submission and retrieval
- `/policy/evaluate` - Synchronous policy evaluation
- `/policy/apply` - Policy versioning and deployment
- `/decision/intent` - Human decision recording
- `/decision/override` - Policy override tracking
- `/ai/generation` - AI output provenance
- `/ai/deployment` - AI system deployment tracking
- `/ai/replay/{id}` - Deterministic AI replay

**Implementation approach:**
1. Extend `services/paasn/src/index.ts` with new endpoints
2. Add route handlers for each endpoint group
3. Integrate with LPE core via child process or FFI
4. Add OpenAPI spec generation

### 3. **Sample Policies + Events**

**Status**: Not started

Create day-one policies and sample events that demonstrate emergent capabilities:

**Policies needed:**
- `no-deploy-without-provenance.yaml`
- `require-ai-metadata.yaml`
- `require-override-approval.yaml`
- `require-chain-verification.yaml`
- `require-license-entitlement.yaml`

**Sample events needed:**
- One example for each of the 12 event types
- Demonstrate policy evaluation
- Show chain building
- Illustrate AI replay

**Implementation approach:**
1. Create `examples/policies/` directory
2. Create `examples/events/` directory
3. Add README explaining each policy and event
4. Add scripts to load policies and submit events

### 4. **OpenAPI Specification**

**Status**: Not started

Generate OpenAPI 3.0 spec for all API endpoints to enable:
- Auto-generated client libraries
- API documentation
- Contract testing

**Implementation approach:**
1. Create `api/openapi.yaml`
2. Use tools like `swagger-jsdoc` to generate from code comments
3. Add to CI/CD for validation
4. Host Swagger UI in portal

### 5. **Pricing Matrix**

**Status**: Partial (plans defined, entitlements need mapping)

Current plans:
- **Free**: LPE Core, 7 days retention
- **Pro**: $49/seat/mo, PaaSN, 90 days retention
- **Enterprise**: Custom, Audit + Risk engines, 365 days retention

**Needs:**
- Formal SKU → Entitlement mapping table
- Stripe product/price IDs
- Feature flag system
- Entitlement enforcement in PaaSN

**Implementation approach:**
1. Create `docs/PRICING_MATRIX.md`
2. Define feature flags in license tokens
3. Add entitlement checks to all API endpoints
4. Create Stripe products and prices

### 6. **Enterprise Demo Scenarios**

**Status**: Not started

Create 3 complete demo scenarios:

**Demo 1: SOC2 Audit**
- Setup: Organization with 90 days of provenance data
- Scenario: Auditor requests evidence for CC1-CC9
- Actions: Generate evidence bundle, verify chain, export
- Outcome: Compressed ZIP with all evidence

**Demo 2: Security Incident**
- Setup: Tampered provenance record detected
- Scenario: Security team investigates and responds
- Actions: Isolate node, restore from backup, create incident record
- Outcome: Complete incident timeline with provenance

**Demo 3: AI Replay**
- Setup: AI-generated code deployed to production
- Scenario: Bug found, need to reproduce AI generation
- Actions: Retrieve generation event, replay with same inputs
- Outcome: Deterministic reproduction of AI output

**Implementation approach:**
1. Create `examples/demos/` directory
2. Add setup scripts for each demo
3. Add step-by-step runbooks
4. Add verification scripts

### 7. **Bootstrap Script**

**Status**: Partial (manual steps documented)

Create a single command that:
1. Creates GitHub repository
2. Configures secrets (Stripe, license signing key)
3. Sets up branch protection
4. Deploys portal to Vercel
5. Configures CI/CD workflows

**Implementation approach:**
1. Extend `scripts/bootstrap_repo.sh`
2. Add interactive prompts for configuration
3. Add idempotency (can be run multiple times)
4. Add rollback on failure

---

## Quick Start (Current State)

### 1. Build the Rust Components

```bash
cd lpe-truststack
cargo build --release
```

Binaries will be in `target/release/`:
- `lpe-cli` - Command-line interface
- `lpe-daemon` - Background verification service

### 2. Initialize and Use LPE

```bash
# Initialize database
./target/release/lpe-cli --db sqlite://./lpe.db init

# Create a signed record
echo "Hello, provenance!" > artifact.txt
echo '{"user_id":"alice","tool":"demo"}' > context.json
./target/release/lpe-cli --db sqlite://./lpe.db sign \
  --file artifact.txt \
  --context-json context.json \
  --sign

# Verify the chain
./target/release/lpe-cli --db sqlite://./lpe.db verify
```

### 3. Run the Services

```bash
# Install dependencies
cd services/billing && pnpm install
cd ../paasn && pnpm install
cd ../audit-engine && pnpm install
cd ../risk-engine && pnpm install

# Configure environment
cp services/billing/.env.example services/billing/.env
# Edit .env with your Stripe keys

# Run services
cd services/billing && pnpm dev  # Port 8787
cd services/paasn && pnpm dev    # Port 8788
cd services/audit-engine && pnpm dev  # Port 8789
cd services/risk-engine && pnpm dev   # Port 8790
```

### 4. Deploy the Portal

The portal is a separate Manus webdev project. To deploy:

1. Open the Manus portal project (included in this package)
2. Click "Publish" in the Management UI
3. Configure custom domain if needed

---

## Next Steps

To complete the Trust Operating System, implement the components marked "In Progress" above in this order:

1. **trustctl CLI** - Provides unified interface
2. **Complete API Surface** - Enables programmatic access
3. **Sample Policies + Events** - Demonstrates emergent design
4. **OpenAPI Spec** - Enables client generation
5. **Pricing Matrix** - Enables monetization
6. **Enterprise Demos** - Proves value
7. **Bootstrap Script** - Enables one-click deployment

---

## Architecture Principles

### Trust Spine

All operations must flow through this sequence:

1. **Event is proposed** - User/system initiates an action
2. **Policy gate evaluates** - PaaSN checks policies
3. **Event is signed + chained** - LPE creates immutable record
4. **State becomes immutable** - No modification possible
5. **Interpretation layers derive meaning** - Services query and analyze
6. **Evidence/exports are generated** - Audit packs, risk scores, etc.

**Nothing bypasses this flow.**

### Emergent Design

The system is designed so that new capabilities emerge by:
- **Adding event schemas** (not changing core)
- **Adding policies** (not changing enforcement)
- **Adding exports** (not changing storage)

Examples of emergent capabilities:
- **Deterministic AI replay** - Add `ai_generation` events with parameters
- **Vendor trust capsules** - Add `vendor_capsule_generated` events
- **Regulatory time machines** - Query events with `--as-of` timestamp
- **Insurance telemetry** - Export risk scores with `--insurer` flag

### Event Schema Versioning

All events include `schema_version` field. When schemas evolve:
1. Increment version number
2. Maintain backward compatibility
3. Add migration logic if needed
4. Document changes in `docs/SCHEMA_CHANGELOG.md`

### Policy Versioning

Policies are versioned and signed:
1. Each policy has a `version` field
2. Policy changes create `policy_versioned` events
3. Old policies remain queryable
4. Effective dates control activation

---

## File Structure

```
lpe-truststack/
├── crates/              # Rust core libraries
│   ├── lpe-core/        # Core provenance engine
│   ├── lpe-cli/         # Command-line interface
│   └── lpe-daemon/      # Background verification service
├── services/            # Network services
│   ├── billing/         # Stripe billing + licensing
│   ├── paasn/           # Policy-as-a-System Network
│   ├── audit-engine/    # SOC2 evidence generator
│   └── risk-engine/     # Insurance-grade risk scoring
├── deployments/         # Docker + Kubernetes
│   ├── docker/          # Dockerfiles for all services
│   └── k8s/             # Kubernetes manifests
├── docs/                # Documentation
│   ├── ARCHITECTURE.md
│   ├── THREAT_MODEL.md
│   ├── SOC2_CONTROL_MATRIX.md
│   ├── SOC2_MAPPING.md
│   ├── OPERATOR_PLAYBOOK.md
│   ├── RUNBOOK_*.md
│   └── SECURITY.md
├── tests/               # Integration tests
│   └── integration/     # Test scripts
├── scripts/             # Automation scripts
│   └── bootstrap_repo.sh
├── .github/             # CI/CD workflows
│   └── workflows/
│       ├── trust-gate.yml
│       └── security-scan.yml
├── Cargo.toml           # Rust workspace
├── README.md
├── QUICKSTART.md
└── DELIVERY_NOTES.md
```

---

## Support

For questions or issues:
- Review the documentation in `docs/`
- Check the runbooks for operational procedures
- Refer to the threat model for security considerations
- Consult the SOC2 control matrix for compliance mapping

---

**This is the gravitational core. Everything attaches. Nothing fractures. Value compounds.**
