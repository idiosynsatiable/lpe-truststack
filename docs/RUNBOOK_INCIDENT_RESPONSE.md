_# Runbook: Incident Response

This runbook provides a structured approach for responding to security incidents related to the LPE-TrustStack system. The primary goal is to detect, contain, eradicate, and recover from incidents while minimizing impact and preserving evidence.

## 1. Triage & Identification

**Objective**: Quickly assess an alert or report to determine if it constitutes a real security incident.

| Alert Source | Initial Step |
| :--- | :--- |
| **LPE Daemon `verify_chain` Failure** | 1. Immediately pause any systems that write to the affected LPE database. <br> 2. Isolate the node to prevent further network activity. <br> 3. Proceed to **Containment**. |
| **PaaSN Policy Denial Spike** | 1. Analyze the denial logs in the PaaSN database. <br> 2. Identify the source IP/user and the nature of the denied records. <br> 3. If it appears to be a coordinated attack, block the source IP at the firewall. |
| **Stripe Webhook Signature Failure** | 1. Check the billing service logs for the source of the invalid webhook. <br> 2. If the source is not a known Stripe IP, block it. <br> 3. Verify the configured `STRIPE_WEBHOOK_SECRET` is correct. |
| **Suspected Private Key Compromise** | 1. **Immediately trigger the Key Rotation runbook (`RUNBOOK_KEY_ROTATION.md`)**. <br> 2. Proceed to **Containment**. |

## 2. Containment

**Objective**: Prevent the incident from spreading and causing further damage.

- **Isolate Affected Systems**: Remove the compromised node, service, or user from the network. This could mean shutting down a VM, blocking a user account, or applying restrictive firewall rules.
- **Preserve Evidence**: Take a snapshot of the affected system's disk and memory if possible. Securely copy all relevant logs (service logs, database logs, access logs) to a secure, isolated location.
- **Create a War Room**: Establish a dedicated communication channel (e.g., a private Slack channel or video call) for the incident response team.

## 3. Eradication

**Objective**: Remove the root cause of the incident.

- **Analyze Evidence**: The response team analyzes the preserved evidence to understand the attacker's methods and entry point.
- **Identify Vulnerability**: Determine the vulnerability that was exploited (e.g., a software bug, a weak credential, a misconfiguration).
- **Patch Vulnerability**: Apply the necessary patch, configuration change, or security update to eliminate the vulnerability.

## 4. Recovery

**Objective**: Restore the affected systems to normal operation.

- **Restore from Backup**: For a tampered LPE database, restore from the last known-good backup. The `lpe-daemon` verification logs are critical for identifying this point.
- **Verify System Integrity**: Before bringing the system back online, perform a full verification of the restored data and the system configuration.
- **Re-enable Services**: Gradually bring the services back online, monitoring closely for any unusual activity.

## 5. Post-Incident Activities

**Objective**: Learn from the incident to improve future security posture.

- **Conduct a Post-Mortem**: Within one week of resolving the incident, the team conducts a blameless post-mortem to document the timeline, impact, root cause, and lessons learned.
- **Create a Signed Record of the Incident**: Use the `lpe-cli` to create a detailed, signed provenance record of the incident itself, including the post-mortem report as an artifact. This provides an immutable history for future audits.
- **Update Runbooks and Policies**: Update this runbook and any relevant security policies based on the lessons learned.
