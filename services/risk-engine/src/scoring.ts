/**
 * Insurance-grade Risk Scoring Engine
 * 
 * Scoring methodology:
 * - Base score: 100 (perfect provenance)
 * - Deductions for missing controls
 * - Weighted by severity
 * 
 * Score ranges:
 * - 90-100: Excellent (insurability: high)
 * - 75-89: Good (insurability: medium)
 * - 60-74: Fair (insurability: low, higher premium)
 * - <60: Poor (insurability: denied or very high premium)
 */

export type RiskFactor = {
  factor: string;
  weight: number; // 0-1
  severity: "critical" | "high" | "medium" | "low";
  present: boolean;
  description: string;
};

export type RiskScore = {
  total_score: number; // 0-100
  grade: "A" | "B" | "C" | "D" | "F";
  insurability: "high" | "medium" | "low" | "denied";
  factors: RiskFactor[];
  recommendations: string[];
};

export type ArtifactMetadata = {
  has_signature: boolean;
  has_context: boolean;
  has_inputs: boolean;
  chain_verified: boolean;
  policy_compliant: boolean;
  age_days: number;
  signer_trusted: boolean;
  has_sbom: boolean;
  has_test_evidence: boolean;
  vulnerability_count: number;
};

/**
 * Calculate risk score for an artifact
 */
export function calculateRiskScore(metadata: ArtifactMetadata): RiskScore {
  const factors: RiskFactor[] = [
    {
      factor: "signature_present",
      weight: 0.2,
      severity: "critical",
      present: metadata.has_signature,
      description: "Artifact is cryptographically signed",
    },
    {
      factor: "chain_integrity",
      weight: 0.15,
      severity: "critical",
      present: metadata.chain_verified,
      description: "Provenance chain verified without tampering",
    },
    {
      factor: "policy_compliance",
      weight: 0.15,
      severity: "high",
      present: metadata.policy_compliant,
      description: "Artifact meets organizational policy requirements",
    },
    {
      factor: "context_complete",
      weight: 0.1,
      severity: "high",
      present: metadata.has_context,
      description: "Complete context metadata (tool, model, command)",
    },
    {
      factor: "input_provenance",
      weight: 0.1,
      severity: "medium",
      present: metadata.has_inputs,
      description: "Input artifacts have provenance records",
    },
    {
      factor: "signer_trust",
      weight: 0.1,
      severity: "high",
      present: metadata.signer_trusted,
      description: "Signer key is in approved/trusted list",
    },
    {
      factor: "sbom_present",
      weight: 0.08,
      severity: "medium",
      present: metadata.has_sbom,
      description: "Software Bill of Materials available",
    },
    {
      factor: "test_evidence",
      weight: 0.07,
      severity: "medium",
      present: metadata.has_test_evidence,
      description: "Test execution evidence linked",
    },
    {
      factor: "vulnerability_free",
      weight: 0.05,
      severity: "low",
      present: metadata.vulnerability_count === 0,
      description: "No known vulnerabilities in dependencies",
    },
  ];

  // Calculate deductions
  let total_score = 100;
  const recommendations: string[] = [];

  for (const factor of factors) {
    if (!factor.present) {
      const deduction = factor.weight * 100;
      total_score -= deduction;

      recommendations.push(
        `[${factor.severity.toUpperCase()}] Add ${factor.factor}: ${factor.description}`
      );
    }
  }

  // Additional deduction for vulnerabilities
  if (metadata.vulnerability_count > 0) {
    const vuln_deduction = Math.min(metadata.vulnerability_count * 2, 10);
    total_score -= vuln_deduction;
    recommendations.push(
      `[HIGH] Remediate ${metadata.vulnerability_count} known vulnerabilities`
    );
  }

  // Clamp score
  total_score = Math.max(0, Math.min(100, total_score));

  // Determine grade and insurability
  const grade = getGrade(total_score);
  const insurability = getInsurability(total_score);

  return {
    total_score: Math.round(total_score * 10) / 10,
    grade,
    insurability,
    factors,
    recommendations,
  };
}

function getGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 50) return "D";
  return "F";
}

function getInsurability(score: number): "high" | "medium" | "low" | "denied" {
  if (score >= 90) return "high";
  if (score >= 75) return "medium";
  if (score >= 60) return "low";
  return "denied";
}

/**
 * Calculate aggregate risk score for a collection of artifacts
 */
export function calculateAggregateScore(scores: RiskScore[]): RiskScore {
  if (scores.length === 0) {
    return {
      total_score: 0,
      grade: "F",
      insurability: "denied",
      factors: [],
      recommendations: ["No artifacts to score"],
    };
  }

  const avg_score = scores.reduce((sum, s) => sum + s.total_score, 0) / scores.length;

  // Aggregate recommendations (deduplicate)
  const all_recommendations = new Set<string>();
  scores.forEach((s) => s.recommendations.forEach((r) => all_recommendations.add(r)));

  // Aggregate factors (take worst case for each factor)
  const factor_map = new Map<string, RiskFactor>();
  scores.forEach((s) => {
    s.factors.forEach((f) => {
      const existing = factor_map.get(f.factor);
      if (!existing || !f.present) {
        factor_map.set(f.factor, f);
      }
    });
  });

  return {
    total_score: Math.round(avg_score * 10) / 10,
    grade: getGrade(avg_score),
    insurability: getInsurability(avg_score),
    factors: Array.from(factor_map.values()),
    recommendations: Array.from(all_recommendations),
  };
}
