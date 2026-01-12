import express from "express";
import dotenv from "dotenv";
import { calculateRiskScore, calculateAggregateScore, type ArtifactMetadata } from "./scoring.js";

dotenv.config();

const PORT = Number(process.env.PORT || "8790");

const app = express();
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "risk-engine" });
});

// Score a single artifact
app.post("/api/v1/score/artifact", (req, res) => {
  const metadata: ArtifactMetadata = req.body;

  if (!metadata) {
    return res.status(400).json({ error: "artifact metadata required" });
  }

  // Set defaults for missing fields
  const complete_metadata: ArtifactMetadata = {
    has_signature: metadata.has_signature ?? false,
    has_context: metadata.has_context ?? false,
    has_inputs: metadata.has_inputs ?? false,
    chain_verified: metadata.chain_verified ?? false,
    policy_compliant: metadata.policy_compliant ?? false,
    age_days: metadata.age_days ?? 0,
    signer_trusted: metadata.signer_trusted ?? false,
    has_sbom: metadata.has_sbom ?? false,
    has_test_evidence: metadata.has_test_evidence ?? false,
    vulnerability_count: metadata.vulnerability_count ?? 0,
  };

  const score = calculateRiskScore(complete_metadata);

  res.json(score);
});

// Score multiple artifacts (aggregate)
app.post("/api/v1/score/aggregate", (req, res) => {
  const { artifacts } = req.body;

  if (!artifacts || !Array.isArray(artifacts)) {
    return res.status(400).json({ error: "artifacts array required" });
  }

  const scores = artifacts.map((metadata: ArtifactMetadata) => {
    const complete_metadata: ArtifactMetadata = {
      has_signature: metadata.has_signature ?? false,
      has_context: metadata.has_context ?? false,
      has_inputs: metadata.has_inputs ?? false,
      chain_verified: metadata.chain_verified ?? false,
      policy_compliant: metadata.policy_compliant ?? false,
      age_days: metadata.age_days ?? 0,
      signer_trusted: metadata.signer_trusted ?? false,
      has_sbom: metadata.has_sbom ?? false,
      has_test_evidence: metadata.has_test_evidence ?? false,
      vulnerability_count: metadata.vulnerability_count ?? 0,
    };
    return calculateRiskScore(complete_metadata);
  });

  const aggregate = calculateAggregateScore(scores);

  res.json({
    aggregate,
    individual_scores: scores,
  });
});

// Get scoring methodology documentation
app.get("/api/v1/methodology", (req, res) => {
  res.json({
    description: "Insurance-grade risk scoring for provenance artifacts",
    base_score: 100,
    factors: [
      { factor: "signature_present", weight: 0.2, severity: "critical" },
      { factor: "chain_integrity", weight: 0.15, severity: "critical" },
      { factor: "policy_compliance", weight: 0.15, severity: "high" },
      { factor: "context_complete", weight: 0.1, severity: "high" },
      { factor: "input_provenance", weight: 0.1, severity: "medium" },
      { factor: "signer_trust", weight: 0.1, severity: "high" },
      { factor: "sbom_present", weight: 0.08, severity: "medium" },
      { factor: "test_evidence", weight: 0.07, severity: "medium" },
      { factor: "vulnerability_free", weight: 0.05, severity: "low" },
    ],
    score_ranges: {
      "90-100": { grade: "A", insurability: "high" },
      "75-89": { grade: "B", insurability: "medium" },
      "60-74": { grade: "C", insurability: "low" },
      "50-59": { grade: "D", insurability: "denied" },
      "0-49": { grade: "F", insurability: "denied" },
    },
  });
});

app.listen(PORT, () => {
  console.log(`Risk Engine listening on :${PORT}`);
});
