# LPE-TrustStack

**The Trust Operating System**

*Built by Dallas Cullen Whitten with Manus AI*

---

**LPE-TrustStack** is a production-ready, enterprise-grade system for establishing and verifying digital provenance. It provides a complete solution for creating tamper-evident, append-only logs of events, enforcing organizational policies, generating audit-ready evidence packs, and scoring artifacts for insurance-grade risk assessment.

The system is designed with a local-first, offline-verifiable architecture, ensuring that provenance data can be trusted even in disconnected or untrusted environments. It is composed of several modular, interoperable services that can be deployed together or independently.

## Core Components

| Service                 | Language       | Description                                                                                             |
| ----------------------- | -------------- | ------------------------------------------------------------------------------------------------------- |
| **Local Provenance Engine** | Rust           | Core append-only, tamper-evident hash chain logic, CLI for local operations, and a daemon for continuous verification. |
| **PaaSN Service**           | Node.js (TS)   | Policy as a Service Node: A policy gate for enforcing rules, managing attestations, and checking license entitlements. |
| **Audit Engine**          | Node.js (TS)   | Compresses provenance data into SOC2-compliant evidence packs, mapping artifacts to Common Criteria (CC1-CC9). |
| **Risk Engine**           | Node.js (TS)   | Provides insurance-grade risk scoring for artifacts based on their provenance and associated metadata.      |
| **Billing Service**       | Node.js (TS)   | Integrates with Stripe for subscription management and issues offline-verifiable Ed25519-signed license tokens. |
| **Frontend Portal**       | React (TS)     | A web interface for organization setup, key management, license downloads, and viewing provenance data. (Scaffold) |

## Key Features

- **Local-First & Offline Verification**: All provenance chains can be verified locally without needing to trust a central server.
- **Tamper-Evident Chains**: Uses a BLAKE3-based hash chain to ensure the integrity and immutability of records.
- **Cryptographic Signatures**: Supports Ed25519 signatures for non-repudiation and source authentication.
- **Policy Enforcement**: The PaaSN service acts as a gate to enforce organizational rules on provenance data before it is accepted.
- **SOC2 Compliance Automation**: The Audit Engine maps provenance evidence directly to SOC 2 Common Criteria, dramatically simplifying compliance efforts.
- **Risk Scoring**: Quantifiable, insurance-grade risk scores provide clear metrics for the trustworthiness of digital assets.
- **Stripe Integration**: Production-ready billing for Pro and Enterprise subscription plans, with a secure customer portal.
- **Modular Architecture**: Services are containerized and can be deployed independently or as a complete stack using Docker or Kubernetes.

## Getting Started

### Prerequisites

- [Rust](https://www.rust-lang.org/tools/install)
- [Node.js](https://nodejs.org/)
- [Docker](https://www.docker.com/get-started)
- [Stripe CLI](https://stripe.com/docs/stripe-cli) (for testing billing)

### Build & Run

1.  **Build Rust Components**:

    ```bash
    cd /home/ubuntu/lpe-truststack
    source "$HOME/.cargo/env"
    cargo build --release
    ```

2.  **Install Node.js Dependencies**:

    ```bash
    # Run this in each of the services/* directories
    cd services/paasn && npm install
    cd ../audit-engine && npm install
    cd ../risk-engine && npm install
    cd ../billing && npm install
    ```

3.  **Run Services**:

    Refer to the `README.md` file within each service directory for specific instructions on configuration and execution.

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Threat Model](docs/THREAT_MODEL.md)
- [SOC 2 Mapping](docs/SOC2_MAPPING.md)
- **Runbooks**:
  - [Key Rotation](docs/RUNBOOK_KEY_ROTATION.md)
  - [Incident Response](docs/RUNBOOK_INCIDENT_RESPONSE.md)
  - [Disaster Recovery](docs/RUNBOOK_DISASTER_RECOVERY.md)

## Credits

**Created by**: Dallas Cullen Whitten

**Built with**: Manus AI

**Date**: January 2026

See [CREDITS.md](CREDITS.md) for full attribution.

## License

Copyright © 2026 Dallas Cullen Whitten

All rights reserved.
