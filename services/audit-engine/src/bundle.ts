import fs from "fs";
import path from "path";
import archiver from "archiver";
import { createHash } from "crypto";
import { mapEvidenceToSOC2, type EvidenceType } from "./soc2-mapping.js";

export type EvidenceRecord = {
  record_hash: string;
  created_at: string;
  evidence_type: EvidenceType;
  soc2_criteria: string[];
  payload: any;
};

export type BundleManifest = {
  version: "1.0";
  org_id: string;
  start_date: string;
  end_date: string;
  generated_at: string;
  record_count: number;
  root_hash: string;
  tool_version: string;
  soc2_coverage: string[];
};

/**
 * Generate an evidence bundle (JSONL + manifest + attachments)
 */
export async function generateEvidenceBundle(
  org_id: string,
  start_date: string,
  end_date: string,
  records: EvidenceRecord[],
  attachments: { name: string; path: string }[],
  output_dir: string
): Promise<string> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const bundle_name = `evidence-bundle-${org_id}-${timestamp}`;
  const bundle_dir = path.join(output_dir, bundle_name);

  // Create bundle directory
  fs.mkdirSync(bundle_dir, { recursive: true });

  // Write records as JSONL
  const jsonl_path = path.join(bundle_dir, "records.jsonl");
  const jsonl_lines = records.map((r) => JSON.stringify(r)).join("\n");
  fs.writeFileSync(jsonl_path, jsonl_lines);

  // Compute root hash (hash of all record hashes concatenated)
  const root_hash = createHash("sha256")
    .update(records.map((r) => r.record_hash).join(""))
    .digest("hex");

  // Determine SOC2 coverage
  const soc2_coverage = new Set<string>();
  records.forEach((r) => {
    r.soc2_criteria.forEach((c) => soc2_coverage.add(c));
  });

  // Generate manifest
  const manifest: BundleManifest = {
    version: "1.0",
    org_id,
    start_date,
    end_date,
    generated_at: new Date().toISOString(),
    record_count: records.length,
    root_hash,
    tool_version: "lpe-audit-engine@0.1.0",
    soc2_coverage: Array.from(soc2_coverage).sort(),
  };

  fs.writeFileSync(path.join(bundle_dir, "manifest.json"), JSON.stringify(manifest, null, 2));

  // Write root hash
  fs.writeFileSync(path.join(bundle_dir, "root_hash.txt"), root_hash);

  // Copy attachments
  if (attachments.length > 0) {
    const attachments_dir = path.join(bundle_dir, "attachments");
    fs.mkdirSync(attachments_dir, { recursive: true });

    for (const att of attachments) {
      const dest = path.join(attachments_dir, att.name);
      fs.copyFileSync(att.path, dest);
    }
  }

  // Create ZIP archive
  const zip_path = path.join(output_dir, `${bundle_name}.zip`);
  await createZipArchive(bundle_dir, zip_path);

  // Clean up directory
  fs.rmSync(bundle_dir, { recursive: true, force: true });

  return zip_path;
}

/**
 * Create a ZIP archive from a directory
 */
function createZipArchive(source_dir: string, output_path: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(output_path);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => resolve());
    archive.on("error", (err) => reject(err));

    archive.pipe(output);
    archive.directory(source_dir, false);
    archive.finalize();
  });
}

/**
 * Convert LPE records to evidence records with SOC2 mapping
 */
export function mapLPERecordsToEvidence(lpe_records: any[]): EvidenceRecord[] {
  return lpe_records.map((rec) => {
    // Infer evidence type from record context
    const evidence_type = inferEvidenceType(rec);
    const soc2_criteria = mapEvidenceToSOC2(evidence_type);

    return {
      record_hash: rec.record_hash,
      created_at: rec.created_at,
      evidence_type,
      soc2_criteria,
      payload: rec.payload,
    };
  });
}

function inferEvidenceType(record: any): EvidenceType {
  const tags = record.payload?.context?.tags || [];
  const artifact_name = record.payload?.artifact_name || "";

  if (tags.includes("release") || artifact_name.includes("release")) {
    return "release_provenance";
  }
  if (tags.includes("test") || artifact_name.includes("test")) {
    return "test_run";
  }
  if (tags.includes("policy") || artifact_name.includes("policy")) {
    return "policy_snapshot";
  }
  if (tags.includes("verification") || artifact_name.includes("verification")) {
    return "verification_log";
  }
  if (tags.includes("incident") || artifact_name.includes("incident")) {
    return "incident_drill";
  }
  if (tags.includes("key_rotation") || artifact_name.includes("key_rotation")) {
    return "key_rotation";
  }
  if (tags.includes("backup") || artifact_name.includes("backup")) {
    return "backup_verification";
  }
  if (tags.includes("sbom") || artifact_name.includes("sbom")) {
    return "dependency_inventory";
  }
  if (tags.includes("access") || artifact_name.includes("access")) {
    return "access_log";
  }

  // Default: signed record
  return "signed_record";
}
