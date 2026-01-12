# LPE-TrustStack Examples

This directory contains sample policies and events that demonstrate the emergent design principles of the Trust Operating System.

## Directory Structure

```
examples/
├── policies/          # Sample policy definitions
│   ├── no-deploy-without-provenance.yaml
│   ├── require-ai-metadata.yaml
│   ├── require-override-approval.yaml
│   └── require-chain-verification.yaml
├── events/            # Sample event JSON
│   ├── artifact_signed.json
│   ├── ai_generation.json
│   ├── decision_intent.json
│   ├── override_granted.json
│   └── incident_event.json
└── demos/             # Complete demo scenarios
    ├── soc2-audit/
    ├── security-incident/
    └── ai-replay/
```

## Sample Policies

### 1. No Deploy Without Provenance

**File**: `policies/no-deploy-without-provenance.yaml`

This is the foundational policy for the Trust Operating System. It ensures that no artifact can be deployed to production without:
- A signed provenance record
- Deployment context (target environment)
- Approver information
- No known vulnerabilities

**Emergent capabilities enabled:**
- Deployment auditability
- Change tracking
- Compliance automation

**Usage:**
```bash
trustctl policy apply policies/no-deploy-without-provenance.yaml
```

### 2. Require AI Metadata

**File**: `policies/require-ai-metadata.yaml`

Ensures all AI-generated outputs include complete generation metadata, enabling:
- Deterministic replay
- Model governance
- AI audit trails

**Emergent capabilities enabled:**
- Deterministic AI replay
- AI system auditability
- Model version tracking

**Usage:**
```bash
trustctl policy apply policies/require-ai-metadata.yaml
```

## Sample Events

### 1. Artifact Signed

**File**: `events/artifact_signed.json`

Demonstrates a complete provenance record for a deployed artifact with:
- Artifact hash (BLAKE3)
- Signer public key
- Digital signature
- Rich context (build ID, CI pipeline, commit hash, approver)

**Test this event:**
```bash
# Submit the event
trustctl sign --event-file events/artifact_signed.json

# Verify it was recorded
trustctl chain status

# Test against policy
trustctl policy test events/artifact_signed.json
```

### 2. AI Generation

**File**: `events/ai_generation.json`

Demonstrates AI output provenance with:
- Model and version
- Prompt hash (for privacy)
- Output hash
- Generation parameters (temperature, seed, etc.)
- Deterministic flag

**Test this event:**
```bash
# Record the AI generation
trustctl ai record-generation --event-file events/ai_generation.json

# Later, replay the generation
trustctl ai replay evt_ai_gen_20260111_001
```

### 3. Decision Intent

**File**: `events/decision_intent.json`

Demonstrates human decision provenance with:
- Decision type (approve/reject/defer)
- Approver identity
- Reason
- Approval chain
- Related artifacts

**Test this event:**
```bash
# Record the decision
trustctl decide approve deployment_request_prod_v1.2.3 \
  --reason "All tests passed, security scan clean" \
  --event-file events/decision_intent.json

# View decision history
trustctl audit snapshot --as-of 2026-01-11T13:00:00Z
```

## Emergent Design Principles

These examples demonstrate how new capabilities emerge by **adding schemas, policies, and exports** without changing the core:

### 1. Deterministic AI Replay

By adding the `ai_generation` event schema with parameters, the system naturally enables:
- Recording all AI generation parameters
- Storing prompt and output hashes
- Replaying generations with identical inputs
- Auditing AI system behavior

**No core changes needed** - just query events and replay.

### 2. Vendor Trust Capsules

By adding the `vendor_capsule_generated` event schema, the system enables:
- Vendor attestations
- SBOM tracking
- Trust verification
- Supply chain security

**No core changes needed** - just add the event type.

### 3. Regulatory Time Machines

By storing all events with timestamps, the system enables:
- "As-of" queries (what was the state at time T?)
- Compliance reporting for any time period
- Incident timelines
- Change history

**No core changes needed** - just query with time filters.

### 4. Insurance Telemetry

By adding the `risk_score_computed` event schema, the system enables:
- Continuous risk assessment
- Insurability ratings
- Risk trend analysis
- Cyber insurance integration

**No core changes needed** - just export risk scores.

## Demo Scenarios

See the `demos/` directory for complete, runnable demo scenarios:

### 1. SOC2 Audit Demo

**Directory**: `demos/soc2-audit/`

Demonstrates:
- 90 days of provenance data
- Evidence bundle generation
- SOC2 CC1-CC9 mapping
- Auditor-ready export

**Run:**
```bash
cd demos/soc2-audit
./setup.sh
./run-demo.sh
```

### 2. Security Incident Demo

**Directory**: `demos/security-incident/`

Demonstrates:
- Tampered record detection
- Incident response
- Backup restoration
- Incident timeline generation

**Run:**
```bash
cd demos/security-incident
./setup.sh
./run-demo.sh
```

### 3. AI Replay Demo

**Directory**: `demos/ai-replay/`

Demonstrates:
- AI code generation
- Deployment tracking
- Bug discovery
- Deterministic replay

**Run:**
```bash
cd demos/ai-replay
./setup.sh
./run-demo.sh
```

## Creating Your Own Policies

To create a new policy:

1. Copy an existing policy as a template
2. Define your rules (see rule types below)
3. Set enforcement mode (synchronous/asynchronous)
4. Add metadata (tags, SOC2 controls)
5. Apply with `trustctl policy apply`

### Rule Types

- `require_signature` - Require digital signature
- `require_context_field` - Require specific context field
- `deny_pattern` - Block based on pattern matching
- `require_event_type` - Require specific event type
- `require_input_provenance` - Require provenance for inputs

## Creating Your Own Events

To create a new event:

1. Choose the appropriate event type (see 12 mandatory types)
2. Fill in all required fields
3. Add rich context
4. Sign the event
5. Submit with `trustctl sign --event-file`

### Event Types

1. `artifact_signed` - Artifact provenance
2. `policy_versioned` - Policy lifecycle
3. `decision_intent` - Human decisions
4. `override_granted` - Policy overrides
5. `ai_generation` - AI outputs
6. `ai_deployment` - AI deployments
7. `config_change` - Configuration changes
8. `risk_score_computed` - Risk assessments
9. `evidence_exported` - Audit exports
10. `license_issued` - License tracking
11. `vendor_capsule_generated` - Vendor trust
12. `incident_event` - Security incidents

## Testing Policies

Test a policy against an event:

```bash
trustctl policy test events/artifact_signed.json
```

Output:
```
Policy: no-deploy-without-provenance
Status: PASS
Rules evaluated: 4
Rules passed: 4
Rules failed: 0
```

## Next Steps

1. Review the sample policies and events
2. Run the demo scenarios
3. Create your own policies for your use case
4. Define custom event schemas (extend the 12 mandatory types)
5. Build interpretation layers (query and analyze events)

---

**Remember**: The Trust Operating System is designed for emergent capabilities. Don't change the core - add schemas, policies, and exports.
