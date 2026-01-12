/**
 * SOC2 Common Criteria (CC1-CC9) Evidence Mapping
 */

export type SOC2Criterion =
  | "CC1"
  | "CC2"
  | "CC3"
  | "CC4"
  | "CC5"
  | "CC6"
  | "CC7"
  | "CC8"
  | "CC9";

export type EvidenceType =
  | "signed_record"
  | "policy_snapshot"
  | "access_log"
  | "verification_log"
  | "incident_drill"
  | "key_rotation"
  | "release_provenance"
  | "test_run"
  | "backup_verification"
  | "dependency_inventory";

export type EvidenceMapping = {
  criterion: SOC2Criterion;
  control_objective: string;
  evidence_types: EvidenceType[];
  description: string;
};

export const SOC2_MAPPINGS: EvidenceMapping[] = [
  {
    criterion: "CC1",
    control_objective: "Control Environment",
    evidence_types: ["signed_record", "release_provenance", "policy_snapshot"],
    description:
      "Key ownership via Ed25519 signing keys; repo governance with CODEOWNERS; node ownership via PaaSN registration",
  },
  {
    criterion: "CC2",
    control_objective: "Communication & Information",
    evidence_types: ["policy_snapshot", "signed_record"],
    description:
      "Versioned policy configs signed and recorded in LPE; evidence index enumerates artifacts + hashes",
  },
  {
    criterion: "CC3",
    control_objective: "Risk Assessment",
    evidence_types: ["signed_record"],
    description: "Threat model + risk register in repo; risk scoring outputs for artifacts/pipelines",
  },
  {
    criterion: "CC4",
    control_objective: "Monitoring Activities",
    evidence_types: ["verification_log"],
    description:
      "Scheduled chain verification jobs; alerts on verify failure or policy denial spikes",
  },
  {
    criterion: "CC5",
    control_objective: "Control Activities",
    evidence_types: ["policy_snapshot", "access_log"],
    description:
      "PaaSN policy gates: deny publish if provenance incomplete, require signature from approved keys",
  },
  {
    criterion: "CC6",
    control_objective: "Logical & Physical Access Controls",
    evidence_types: ["access_log", "key_rotation"],
    description:
      "PaaSN authentication (OIDC/SSO); least privilege roles; key rotation records",
  },
  {
    criterion: "CC7",
    control_objective: "System Operations",
    evidence_types: ["incident_drill", "dependency_inventory"],
    description:
      "Immutable logs for operational events; incident response runbook; dependency scanning + SBOM",
  },
  {
    criterion: "CC8",
    control_objective: "Change Management",
    evidence_types: ["release_provenance", "test_run"],
    description:
      "CI signs builds/releases; provenance records link commit hash → artifact hash; required tests for merge",
  },
  {
    criterion: "CC9",
    control_objective: "Risk Mitigation",
    evidence_types: ["backup_verification", "dependency_inventory"],
    description:
      "Vendor/dependency tracking + SCA; backup/restore procedures for provenance DB; disaster recovery runbook",
  },
];

/**
 * Map evidence type to SOC2 criteria
 */
export function mapEvidenceToSOC2(evidenceType: EvidenceType): SOC2Criterion[] {
  return SOC2_MAPPINGS.filter((m) => m.evidence_types.includes(evidenceType)).map(
    (m) => m.criterion
  );
}

/**
 * Get all evidence types for a criterion
 */
export function getEvidenceTypesForCriterion(criterion: SOC2Criterion): EvidenceType[] {
  const mapping = SOC2_MAPPINGS.find((m) => m.criterion === criterion);
  return mapping ? mapping.evidence_types : [];
}
