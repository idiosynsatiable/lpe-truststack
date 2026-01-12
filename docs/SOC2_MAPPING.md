# SOC 2 Common Criteria Mapping

This document provides a detailed mapping between the AICPA Trust Services Criteria (TSC) Common Criteria (CC1-CC9) and the evidence that the LPE-TrustStack system can produce. This mapping is designed to streamline SOC 2 Type II audits by automating the collection and organization of evidence.

## Overview

SOC 2 is a framework for managing and securing customer data based on five Trust Service Principles: **Security** (mandatory), **Availability**, **Processing Integrity**, **Confidentiality**, and **Privacy**. The Common Criteria (CC1-CC9) are the foundational controls that support all five principles.

The LPE-TrustStack system is designed to generate immutable, auditable evidence for each of these criteria. The Audit Engine automatically maps provenance records to the appropriate criteria, creating evidence packs that can be directly submitted to auditors.

## Criteria Mappings

### CC1: Control Environment

**Control Objective**: The entity demonstrates a commitment to integrity and ethical values, exercises oversight responsibility, establishes structure and authority, demonstrates commitment to competence, and enforces accountability.

**How LPE-TrustStack Addresses This**:

-   **Key Ownership**: Ed25519 signing keys are assigned to specific roles (human or service). The `signer_pubkey` field in each record identifies who created it.
-   **Repo Governance**: CODEOWNERS files, protected branches, and required reviews are enforced at the repository level. Changes to policies and code are tracked via provenance records.
-   **Node Ownership**: PaaSN nodes are registered to an organization and an administrator. Access is controlled via OIDC.

**Evidence Produced**:

-   Signed records containing `signer_pubkey`.
-   Release provenance records (build + deploy) signed by a CI key.
-   Access policy snapshots (PaaSN config exports).

**Testable Control**: Attempt to insert an unsigned record at the policy gate. The PaaSN must deny it and log the denial.

---

### CC2: Communication & Information

**Control Objective**: The entity obtains or generates and uses relevant, quality information to support the functioning of internal control. The entity internally communicates information, including objectives and responsibilities for internal control, necessary to support the functioning of internal control.

**How LPE-TrustStack Addresses This**:

-   **Versioned Policies**: Policy configurations are stored as JSON/YAML files, versioned, and signed. Each policy change creates a new record in the LPE.
-   **Evidence Index**: The Audit Engine maintains an index of all evidence artifacts, including their hashes and the SOC 2 criteria they support.

**Evidence Produced**:

-   `docs/` directory containing policies and procedures.
-   Policy export files from PaaSN.
-   LPE records referencing policy hashes.
-   Audit bundle exports (JSONL + root hash + manifest).

**Testable Control**: Recreate an evidence pack for a specific date range and verify it offline using the `lpe-cli`.

---

### CC3: Risk Assessment

**Control Objective**: The entity specifies objectives with sufficient clarity to enable the identification and assessment of risks relating to objectives. The entity identifies risks to the achievement of its objectives across the entity and analyzes risks as a basis for determining how the risks should be managed.

**How LPE-TrustStack Addresses This**:

-   **Threat Model**: A comprehensive threat model (STRIDE-based) is maintained in the repository.
-   **Risk Register**: The Risk Engine provides quantifiable risk scores for artifacts and pipelines.
-   **Versioned Risk Models**: Changes to the risk scoring algorithm are versioned and recorded.

**Evidence Produced**:

-   Signed threat model version hashes.
-   Risk scoring outputs for artifacts/pipelines.
-   Risk Engine methodology documentation.

**Testable Control**: Update the risk model and require an approval + signed change record before it is deployed.

---

### CC4: Monitoring Activities

**Control Objective**: The entity selects, develops, and performs ongoing and/or separate evaluations to ascertain whether the components of internal control are present and functioning.

**How LPE-TrustStack Addresses This**:

-   **Scheduled Verification**: The `lpe-daemon` runs continuous chain verification jobs.
-   **Alerting**: The daemon can be configured to send alerts (e.g., to Slack, PagerDuty) on verification failure or policy denial spikes.

**Evidence Produced**:

-   Verification run logs (signed).
-   Failure records (signed).
-   Monitoring metrics exports (e.g., Prometheus metrics).

**Testable Control**: Inject a tampered record into a test database. The verification job must detect it and trigger an alert.

---

### CC5: Control Activities

**Control Objective**: The entity selects and develops control activities that contribute to the mitigation of risks to the achievement of objectives to acceptable levels.

**How LPE-TrustStack Addresses This**:

-   **PaaSN Policy Gates**: The PaaSN enforces a variety of control activities, including:
    -   Denying publication if provenance is incomplete.
    -   Requiring signatures from approved keys.
    -   Requiring specific context fields for regulated workflows.

**Evidence Produced**:

-   Deny logs with associated artifact identifiers.
-   Policy configuration snapshot hashes.
-   Policy decision records.

**Testable Control**: Attempt to publish an artifact that is missing a required context field. The PaaSN must deny it with an explicit reason code.

---

### CC6: Logical & Physical Access Controls

**Control Objective**: The entity restricts logical and physical access to information and system components.

**How LPE-TrustStack Addresses This**:

-   **Authentication**: PaaSN uses OIDC/SSO for user authentication. MFA can be enforced via the OIDC provider.
-   **Authorization**: Least privilege roles are defined (Admin, Auditor, Creator, Verifier).
-   **Key Management**: Signing keys are stored in OS keychains or TPMs where available. A key rotation runbook is provided.

**Evidence Produced**:

-   Auth logs (login, token issuance, privileged actions).
-   Key rotation records (signed).
-   Access control policy snapshots.

**Testable Control**: Attempt a privileged action (e.g., updating a policy) with an auditor role. The PaaSN must deny it and log the attempt.

---

### CC7: System Operations

**Control Objective**: The entity defines and implements policies and procedures to support the achievement of objectives relevant to system operations.

**How LPE-TrustStack Addresses This**:

-   **Immutable Logs**: Operational events (deploys, config changes) are recorded into the LPE.
-   **Incident Response**: A detailed incident response runbook is provided.
-   **Vulnerability Management**: Dependency scanning (e.g., `npm audit`, `cargo audit`) is integrated into CI. SBOMs are collected by the Audit Engine.

**Evidence Produced**:

-   Signed incident drill results.
-   SBOM hashes + scan outputs.
-   Deployment records.

**Testable Control**: Conduct a simulated incident drill and generate a signed evidence pack for the drill.

---

### CC8: Change Management

**Control Objective**: The entity authorizes, designs, develops or acquires, configures, documents, tests, approves, and implements changes to infrastructure, data, software, and procedures to meet its objectives.

**How LPE-TrustStack Addresses This**:

-   **CI Signing**: The CI system signs all builds and releases. Provenance records link the commit hash to the artifact hash.
-   **Required Tests**: Tests must pass before a merge is allowed. Release gating is enforced.
-   **Change Tracking**: All changes to code, policies, and configurations are tracked via Git and recorded in the LPE.

**Evidence Produced**:

-   Release records: includes toolchain, commit hash, build arguments, artifact hashes.
-   Test run records: includes suite hash + results hash.
-   Change approval records.

**Testable Control**: Attempt to deploy an artifact without a signed release record. The deployment system must deny it.

---

### CC9: Risk Mitigation

**Control Objective**: The entity identifies, selects, and develops risk mitigation activities for risks arising from potential business disruptions.

**How LPE-TrustStack Addresses This**:

-   **Vendor Tracking**: Dependencies are tracked via SBOMs. Software Composition Analysis (SCA) is performed.
-   **Backup & Restore**: A disaster recovery runbook is provided. Backups are verified via offline chain verification.
-   **Continuity Planning**: The system is designed for high availability and can be deployed across multiple regions.

**Evidence Produced**:

-   Backup verification logs (signed).
-   Dependency inventory snapshots.
-   Disaster recovery drill results.

**Testable Control**: Restore the LPE database from a backup and verify root hash continuity.

---

## Evidence Pack Format

The Audit Engine generates evidence packs in the following format:

```
evidence-bundle-{org_id}-{timestamp}.zip
├── records.jsonl           # All provenance records in JSONL format
├── manifest.json           # Metadata: date range, record count, SOC2 coverage
├── root_hash.txt           # Root hash of the chain for verification
└── attachments/            # Optional: policy snapshots, reports, SBOMs
    ├── policy_v1.json
    ├── sbom_20260111.json
    └── ...
```

Each record in `records.jsonl` is tagged with the SOC 2 criteria it provides evidence for, enabling auditors to quickly locate relevant evidence.
