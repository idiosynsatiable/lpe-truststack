# LPE-TrustStack Architecture Overview

The LPE-TrustStack system is designed as a modular, distributed architecture where each component has a well-defined responsibility. This design enables flexible deployment models, from a single-node setup for small teams to a highly available, multi-region deployment for enterprises.

## System Components

The system is composed of five primary services and a command-line interface.

### Local Provenance Engine (LPE)

The **Local Provenance Engine** is the foundational component of the system. It is implemented in Rust for performance, safety, and portability. The LPE is responsible for creating and maintaining an append-only, tamper-evident chain of provenance records.

**Key Features:**

-   **Append-Only Hash Chain**: Each record's hash is computed using the hash of the previous record, creating a cryptographic chain. This structure makes any modification to a past record immediately detectable during verification.
-   **Offline Verification**: The entire chain can be verified locally without requiring network access or trust in a remote server. This is critical for air-gapped environments and for maintaining trust even if the central infrastructure is compromised.
-   **Ed25519 Signatures**: Records can be optionally signed using Ed25519, providing non-repudiation and source authentication.

**Components:**

-   **lpe-core**: The core library that implements the hash chain logic, cryptographic operations, and database interactions.
-   **lpe-cli**: A command-line interface for creating records, verifying chains, and exporting data.
-   **lpe-daemon**: A background service that continuously verifies the integrity of the chain and can send alerts if tampering is detected.

### PaaSN (Policy as a Service Node)

The **PaaSN** service acts as a policy enforcement gate for provenance data. Before a record is accepted or an attestation is created, the PaaSN evaluates it against a set of organizational policies. This ensures that only compliant, high-quality provenance data enters the system.

**Key Features:**

-   **Policy Engine**: Supports a variety of policy rules, including requiring signatures, mandating specific context fields, denying patterns, and requiring input provenance.
-   **Attestation Management**: The PaaSN can create and store attestations for records, which are essentially signed statements that a record meets certain criteria.
-   **License Entitlement Checks**: The PaaSN verifies that an organization's license includes the necessary features before allowing access to its APIs.

**Technology**: Node.js (TypeScript), SQLite

### Audit Compression Engine

The **Audit Engine** transforms raw provenance data into audit-ready evidence packs. It maps provenance records to specific SOC 2 Common Criteria (CC1-CC9), dramatically simplifying the process of demonstrating compliance.

**Key Features:**

-   **SOC 2 Mapping**: Each record is analyzed and tagged with the SOC 2 criteria it provides evidence for.
-   **Evidence Bundle Generation**: The engine can generate a ZIP archive containing a JSONL file of records, a manifest, a root hash, and any attachments. This bundle is suitable for submission to auditors.
-   **Delta Exports**: The engine can export only the records that have changed since a previous export, reducing the size of incremental evidence packs.

**Technology**: Node.js (TypeScript)

### Risk Engine

The **Risk Engine** provides quantifiable, insurance-grade risk scores for digital artifacts based on their provenance. This enables organizations to make data-driven decisions about the trustworthiness of their assets and can be used to support cyber insurance applications.

**Key Features:**

-   **Measurable Metrics**: The scoring algorithm is based on a weighted set of factors, including signature presence, chain integrity, policy compliance, and vulnerability counts.
-   **Insurability Assessment**: Each artifact is assigned a grade (A-F) and an insurability rating (high, medium, low, denied).
-   **Aggregate Scoring**: The engine can calculate aggregate scores for a collection of artifacts, providing a risk profile for an entire project or organization.

**Technology**: Node.js (TypeScript)

### Billing Service

The **Billing Service** integrates with Stripe to manage subscriptions and issues offline-verifiable license tokens. These tokens are used by other services (primarily PaaSN) to enforce entitlements.

**Key Features:**

-   **Stripe Integration**: Handles subscription webhooks, manages customer data, and provides a link to the Stripe Customer Portal.
-   **Offline-Verifiable Licenses**: License tokens are signed with an Ed25519 key. The signature can be verified offline, allowing PaaSN nodes to operate even when disconnected from the billing service.
-   **Entitlement Mapping**: Maps subscription plans (Free, Pro, Enterprise) to specific feature flags (e.g., `paasn`, `audit_engine`, `risk_engine`).

**Technology**: Node.js (TypeScript), Stripe API, SQLite

## Data Flow

The typical data flow through the system is as follows:

1.  **Record Creation**: A user or CI/CD system uses the `lpe-cli` to create a provenance record for an artifact. This record is stored in the local LPE database.
2.  **Policy Evaluation**: The record is sent to the PaaSN service for evaluation. The PaaSN checks the organization's license and evaluates the record against active policies.
3.  **Attestation**: If the record passes the policy gate, the PaaSN creates an attestation and stores it.
4.  **Audit Export**: Periodically, or on-demand, the Audit Engine fetches records from the LPE database and attestations from the PaaSN. It maps these to SOC 2 criteria and generates an evidence bundle.
5.  **Risk Scoring**: The Risk Engine can be queried at any time to calculate a risk score for an artifact based on its provenance metadata.

## Security Model

The security of the LPE-TrustStack system is based on several key principles:

-   **Cryptographic Integrity**: The hash chain and digital signatures ensure that any tampering with provenance data is immediately detectable.
-   **Least Privilege**: Services are designed to operate with the minimum necessary permissions. Role-Based Access Control (RBAC) is enforced at the PaaSN level.
-   **Defense in Depth**: Multiple layers of security are employed, including network segmentation, secret management, and continuous verification.
-   **Offline Trust**: The system is designed so that trust does not depend on the availability or integrity of a central server. Verification can be performed locally.

## Deployment Models

The LPE-TrustStack system supports several deployment models:

-   **Local Development**: All services can be run locally using `npm run dev` and `cargo run`.
-   **Docker**: Services are containerized and can be orchestrated using Docker Compose.
-   **Kubernetes**: For production, the system can be deployed to a Kubernetes cluster using the provided manifests and Kustomize configuration.
-   **Hybrid**: The LPE can be run locally on developer workstations or CI/CD agents, while the PaaSN, Audit Engine, Risk Engine, and Billing services run in the cloud.
