_# LPE-TrustStack Threat Model

This document outlines the threat model for the LPE-TrustStack system, following the STRIDE methodology. Each potential threat is analyzed, and corresponding mitigation strategies are detailed.

## 1. Spoofing

**Threat**: An attacker impersonates a legitimate user, service, or node to inject malicious data or gain unauthorized access.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **Spoofed Provenance Record** | LPE Core, PaaSN | **Ed25519 Signatures**: Records can be signed, and the PaaSN policy gate can be configured to require signatures from a list of trusted public keys. This prevents unsigned or incorrectly signed data from being accepted. |
| **Spoofed Identity (User)** | PaaSN, Frontend | **OIDC Authentication**: The PaaSN service and frontend portal will integrate with an OIDC provider (e.g., Okta, Auth0) to handle user authentication, enforcing MFA and strong identity verification. |
| **Spoofed Node** | PaaSN | **Node Binding in Licenses**: License tokens can be bound to a specific node
 by including a node's public key. The PaaSN service will verify this binding on startup. |
| **Spoofed Webhook Call** | Billing Service | **Stripe Webhook Signatures**: The billing service verifies the signature of all incoming Stripe webhooks to ensure they originate from Stripe. |

## 2. Tampering

**Threat**: An attacker modifies provenance data, policies, or license information without authorization.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **Modification of a Record** | LPE Core, LPE Daemon | **Append-Only Hash Chain**: The core of the LPE is a BLAKE3-based hash chain. Each record's hash is computed using the hash of the previous record, making any modification to a past record immediately detectable. The `lpe-daemon` runs continuous verification to detect tampering. |
| **Modification of Policy** | PaaSN | **Immutable Policy Versions**: Policies are versioned and stored. Updates create new versions rather than modifying existing ones. Policies themselves can be signed and recorded into the LPE to establish provenance. |
| **Modification of License** | PaaSN, Billing | **Digital Signatures**: License tokens are signed with an Ed25519 key. The PaaSN service verifies the signature using a trusted public key before granting entitlements. Any tampering with the license payload will invalidate the signature. |

## 3. Repudiation

**Threat**: An actor denies having performed a malicious action because of a lack of proof.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **Denial of Record Creation** | LPE Core, PaaSN | **Mandatory Signing**: The PaaSN policy `require_signature` ensures that records are associated with a specific signer (user or service). This provides non-repudiation for all recorded events. |
| **Denial of Policy Change** | PaaSN | **Audit Trail**: All policy changes create new, versioned records. These changes can be logged into the LPE, creating an immutable audit trail of who changed what and when. |

## 4. Information Disclosure

**Threat**: An attacker gains access to sensitive information, such as private keys, customer data, or proprietary provenance details.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **License Signing Key Compromise** | Billing Service | **HSM/KMS Integration**: The `LICENSE_SIGNING_SEED_HEX` should be stored in a secure secret management system (e.g., HashiCorp Vault, AWS KMS). The billing service would then use the KMS API for signing operations without exposing the key material. **Key Rotation Runbook**: A clear runbook for rotating the signing key is provided in `docs/RUNBOOK_KEY_ROTATION.md`. |
| **Database Exposure** | All Services | **Network Segmentation & Firewalls**: Services should be deployed in a private network (e.g., VPC), with strict firewall rules allowing only necessary traffic between them. Database ports should not be exposed to the public internet. |
| **Sensitive Data in Provenance** | LPE Core | **Contextual Hashing & Granular Payloads**: The LPE separates the `payload` from the `context`. Sensitive data should not be placed directly in the provenance record. Instead, a hash of the sensitive data can be included, and the data itself stored in a separate, more secure system. |

## 5. Denial of Service (DoS)

**Threat**: An attacker overwhelms the system, making it unavailable to legitimate users.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **Webhook Flood** | Billing Service | **Idempotency Check**: The billing service uses the Stripe event ID to ensure that each webhook event is processed only once, preventing replay attacks and reducing the impact of repeated deliveries. **Rate Limiting**: API gateways or reverse proxies (e.g., Nginx, Cloudflare) should be used to rate-limit incoming requests to all service endpoints. |
| **Large Record Ingestion** | PaaSN, LPE Core | **Payload Size Limits**: The PaaSN service should enforce a maximum size for incoming record payloads to prevent resource exhaustion. **Asynchronous Processing**: For large artifacts, the record can reference an external object store (e.g., S3) instead of including the full artifact bytes. |

## 6. Elevation of Privilege

**Threat**: An attacker with limited access gains unauthorized higher-level permissions.

| Threat Scenario | Affected Component(s) | Mitigation Strategy |
| :--- | :--- | :--- |
| **Gaining Admin Access** | PaaSN, Frontend | **Role-Based Access Control (RBAC)**: The system will implement a clear RBAC model (e.g., Admin, Auditor, Creator, Verifier). OIDC group claims will be mapped to these roles to enforce least privilege. |
| **Bypassing Policy Gate** | PaaSN | **License Entitlement Checks**: The PaaSN service checks the feature flags within the signed license token for every request. An attacker cannot bypass the policy gate without a valid license that has the `paasn` feature enabled. |
