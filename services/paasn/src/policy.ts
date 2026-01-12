import type Database from "better-sqlite3";

export type PolicyRule = {
  type: "require_signature" | "require_context_field" | "deny_pattern" | "require_input_provenance";
  params: Record<string, any>;
};

export type Policy = {
  id?: number;
  org_id: string;
  name: string;
  version: number;
  rules: PolicyRule[];
  active: boolean;
};

export type PolicyDecision = {
  allowed: boolean;
  reason?: string;
  policy_id?: number;
};

/**
 * Evaluate a record against org policies
 */
export function evaluatePolicy(
  db: Database,
  org_id: string,
  record: any
): PolicyDecision {
  // Fetch active policies for org
  const rows = db
    .prepare("SELECT * FROM policies WHERE org_id = ? AND active = 1 ORDER BY version DESC")
    .all(org_id) as any[];

  if (rows.length === 0) {
    // No policies = allow by default (or configure to deny)
    return { allowed: true, reason: "no policies configured" };
  }

  // Evaluate each policy
  for (const row of rows) {
    const policy: Policy = {
      id: row.id,
      org_id: row.org_id,
      name: row.name,
      version: row.version,
      rules: JSON.parse(row.policy_json),
      active: row.active === 1,
    };

    const decision = evaluatePolicyRules(policy, record);
    if (!decision.allowed) {
      // Log decision
      db.prepare(
        `INSERT INTO policy_decisions (org_id, policy_id, artifact_hash, decision, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        org_id,
        policy.id,
        record.payload?.artifact_bytes_sha256 || "unknown",
        "deny",
        decision.reason,
        new Date().toISOString()
      );

      return decision;
    }
  }

  // All policies passed
  return { allowed: true, reason: "all policies passed" };
}

function evaluatePolicyRules(policy: Policy, record: any): PolicyDecision {
  for (const rule of policy.rules) {
    switch (rule.type) {
      case "require_signature":
        if (!record.signer_pubkey || !record.signature) {
          return {
            allowed: false,
            reason: `policy '${policy.name}' requires signature`,
            policy_id: policy.id,
          };
        }
        // Optionally check against approved keys
        if (rule.params.approved_keys) {
          const approved = rule.params.approved_keys as string[];
          if (!approved.includes(record.signer_pubkey)) {
            return {
              allowed: false,
              reason: `signer key not in approved list for policy '${policy.name}'`,
              policy_id: policy.id,
            };
          }
        }
        break;

      case "require_context_field":
        const field = rule.params.field as string;
        const contextValue = record.payload?.context?.[field];
        if (!contextValue) {
          return {
            allowed: false,
            reason: `policy '${policy.name}' requires context field '${field}'`,
            policy_id: policy.id,
          };
        }
        break;

      case "deny_pattern":
        const pattern = new RegExp(rule.params.regex as string);
        const artifactName = record.payload?.artifact_name || "";
        if (pattern.test(artifactName)) {
          return {
            allowed: false,
            reason: `artifact name matches deny pattern in policy '${policy.name}'`,
            policy_id: policy.id,
          };
        }
        break;

      case "require_input_provenance":
        const inputs = record.payload?.context?.inputs || [];
        if (inputs.length === 0 && rule.params.required) {
          return {
            allowed: false,
            reason: `policy '${policy.name}' requires input provenance`,
            policy_id: policy.id,
          };
        }
        break;

      default:
        console.warn(`Unknown policy rule type: ${rule.type}`);
    }
  }

  return { allowed: true };
}

/**
 * Create or update a policy
 */
export function upsertPolicy(db: Database, policy: Policy): number {
  const existing = db
    .prepare("SELECT id, version FROM policies WHERE org_id = ? AND name = ? ORDER BY version DESC LIMIT 1")
    .get(policy.org_id, policy.name) as any;

  const nextVersion = existing ? existing.version + 1 : 1;

  // Deactivate previous versions
  if (existing) {
    db.prepare("UPDATE policies SET active = 0 WHERE org_id = ? AND name = ?").run(
      policy.org_id,
      policy.name
    );
  }

  const result = db
    .prepare(
      `INSERT INTO policies (org_id, name, version, policy_json, created_at, active)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      policy.org_id,
      policy.name,
      nextVersion,
      JSON.stringify(policy.rules),
      new Date().toISOString(),
      1
    );

  return result.lastInsertRowid as number;
}
