# Trade Secret Classification
## LPE-TrustStack Confidential Information

**Owner**: Dallas Cullen Whitten

**Last Updated**: January 12, 2026

---

## WHAT MUST REMAIN SECRET

These components contain proprietary business logic and MUST NOT be published:

### 1. Risk Scoring Weights (`services/risk-engine/src/scoring.ts`)
**SECRET**: Exact weight values for risk metrics
- `signatureCoverageWeight`
- `chainIntegrityWeight`
- `policyComplianceWeight`
- `overrideFrequencyWeight`
- `incidentResponseWeight`
- `changeVelocityWeight`
- `controlDriftWeight`
- `deploymentHygieneWeight`
- `evidenceCompletenessWeight`

**WHY SECRET**: These weights are calibrated based on insurance industry data and represent competitive advantage. Competitors could reverse-engineer our risk model if weights are public.

**PROTECTION**: Keep this file server-side only. Never expose via API. Provide only final risk scores to clients.

---

### 2. Audit Compression Heuristics (`services/audit-engine/src/bundle.ts`)
**SECRET**: Evidence selection and prioritization algorithms
- Which records are "critical" vs "supporting"
- How to minimize bundle size while maximizing auditor value
- Heuristics for detecting incomplete evidence

**WHY SECRET**: These heuristics are derived from working with auditors and represent years of domain expertise compressed into code.

**PROTECTION**: Keep server-side. Clients receive final evidence bundles, not the selection logic.

---

### 3. Policy Enforcement Thresholds (`services/paasn/src/policy.ts`)
**SECRET**: Exact threshold values for policy gates
- Minimum signature strength requirements
- Maximum override frequency before escalation
- Risk score cutoffs for deployment blocking

**WHY SECRET**: Publishing thresholds allows attackers to optimize for "just barely passing" rather than genuine security.

**PROTECTION**: Thresholds are configurable per organization, but default values remain confidential.

---

### 4. License Token Signing Keys
**SECRET**: Ed25519 private keys used to sign license tokens
- Stored in `LICENSE_SIGNING_SEED_HEX` environment variable
- Never committed to git
- Rotated on schedule

**WHY SECRET**: Compromise allows unlimited license generation.

**PROTECTION**: Store in secrets manager (GitHub Secrets, AWS Secrets Manager, etc.). Never log or transmit.

---

### 5. Stripe Webhook Secrets
**SECRET**: Webhook signature verification secrets
- `STRIPE_WEBHOOK_SECRET`

**WHY SECRET**: Allows attacker to forge payment events.

**PROTECTION**: Store in secrets manager. Rotate if compromised.

---

### 6. SOC2 Control Mapping Logic (`services/audit-engine/src/soc2-mapping.ts`)
**PARTIALLY SECRET**: Exact mapping of provenance records to SOC2 controls

**WHY**: While the mapping structure is public (auditors need to see it), the specific heuristics for "what counts as evidence for CC1.4" are proprietary.

**PROTECTION**: Publish the mapping schema, keep the scoring/weighting logic private.

---

## WHAT MAY BE PUBLISHED

These components can be open-sourced without competitive harm:

### 1. Event Schemas (`crates/lpe-core/src/events.rs`)
**PUBLIC**: All 12 event type definitions
- `artifact_signed`
- `policy_versioned`
- `decision_intent`
- `override_granted`
- `ai_generation`
- `ai_deployment`
- `config_change`
- `risk_score_computed`
- `evidence_exported`
- `license_issued`
- `vendor_capsule_generated`
- `incident_event`

**WHY SAFE**: Schemas are necessary for interoperability. Competitors can't replicate value from schemas alone.

---

### 2. CLI Interface (`crates/lpe-cli/src/main.rs`, `crates/trustctl/src/main.rs`)
**PUBLIC**: All CLI commands and flags

**WHY SAFE**: CLI is the user interface. Publishing it improves adoption without revealing secret sauce.

---

### 3. API Endpoints (`services/paasn/src/index.ts`)
**PUBLIC**: All REST API routes and request/response schemas

**WHY SAFE**: APIs are necessary for integration. The value is in the implementation, not the interface.

---

### 4. Cryptographic Primitives (`crates/lpe-core/src/crypto.rs`)
**PUBLIC**: BLAKE3 hashing, Ed25519 signing, chain verification

**WHY SAFE**: These are standard cryptographic operations. No secret algorithms.

---

### 5. Database Schemas (`drizzle/schema.ts`, `crates/lpe-core/migrations/*.sql`)
**PUBLIC**: All table definitions

**WHY SAFE**: Schema design is not proprietary. Competitors can't replicate value from table structure alone.

---

### 6. Documentation (`docs/*.md`)
**PUBLIC**: All architecture docs, threat models, runbooks

**WHY SAFE**: Documentation improves adoption. Competitors still need to build the system.

---

### 7. Deployment Configs (`deployments/docker/`, `deployments/k8s/`)
**PUBLIC**: Dockerfiles, Kubernetes manifests

**WHY SAFE**: Standard deployment patterns. No competitive secrets.

---

## PROTECTION STRATEGY

### For Server-Side Code
- Deploy as compiled binaries (Rust) or minified JS (Node.js)
- Never expose source code via API responses
- Use environment variables for all secrets
- Log only non-sensitive data

### For Client-Side Code
- Assume all client code is readable by attackers
- Never embed secrets in client code
- Validate all inputs server-side (don't trust client validation)

### For Hybrid Components
- Keep secret logic server-side
- Expose only results (scores, decisions, bundles) to clients
- Use API rate limiting to prevent bulk extraction

---

## IF TRADE SECRET IS COMPROMISED

1. **Assess Impact**: What competitive advantage was lost?
2. **Rotate Secrets**: Change all cryptographic keys immediately
3. **Update Logic**: Modify algorithms so compromised version is obsolete
4. **Legal Action**: Consult attorney about trade secret misappropriation claims
5. **Document**: Log the compromise for insurance/legal purposes

---

## EMPLOYEE/CONTRACTOR OBLIGATIONS

Anyone with access to this codebase agrees to:
1. Not disclose trade secrets to third parties
2. Not use trade secrets for personal or competitive purposes
3. Return all confidential materials upon termination
4. Notify owner immediately if trade secret is compromised

---

**Built by Dallas Cullen Whitten with Manus AI**

**Copyright © 2026 Dallas Cullen Whitten. All rights reserved.**
