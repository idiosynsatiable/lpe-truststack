import express from "express";
import dotenv from "dotenv";
import { openDb } from "./db.js";
import { evaluatePolicy, upsertPolicy, type Policy } from "./policy.js";
import { verifyLicense, hasFeature, type SignedLicense } from "./license.js";

dotenv.config();

const PORT = Number(process.env.PORT || "8788");
const PAASN_DB = process.env.PAASN_DB || "./paasn.sqlite";
const LICENSE_PUBKEY_B64 = process.env.LICENSE_PUBKEY_B64 || "";

if (!LICENSE_PUBKEY_B64) {
  console.warn("LICENSE_PUBKEY_B64 not set - license verification disabled");
}

const db = openDb(PAASN_DB);
const app = express();

app.use(express.json());

// Middleware: extract org_id from header or JWT (simplified for demo)
app.use((req, res, next) => {
  const org_id = req.headers["x-org-id"] as string;
  if (!org_id && !req.path.startsWith("/health")) {
    return res.status(401).json({ error: "x-org-id header required" });
  }
  (req as any).org_id = org_id;
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "paasn" });
});

// Policy gate: evaluate a record against policies
app.post("/api/v1/gate", (req, res) => {
  const org_id = (req as any).org_id;
  const record = req.body;

  if (!record || !record.record_hash) {
    return res.status(400).json({ error: "invalid record" });
  }

  // Check license entitlement
  const license = getLicense(org_id);
  if (!hasFeature(license, "paasn")) {
    return res.status(403).json({ error: "paasn feature not enabled for org" });
  }

  const decision = evaluatePolicy(db, org_id, record);

  res.json({
    allowed: decision.allowed,
    reason: decision.reason,
    policy_id: decision.policy_id,
  });
});

// Attest: create an attestation for a record
app.post("/api/v1/attest", (req, res) => {
  const org_id = (req as any).org_id;
  const { record_hash, attestation } = req.body;

  if (!record_hash || !attestation) {
    return res.status(400).json({ error: "record_hash and attestation required" });
  }

  // Check license
  const license = getLicense(org_id);
  if (!hasFeature(license, "paasn")) {
    return res.status(403).json({ error: "paasn feature not enabled for org" });
  }

  try {
    db.prepare(
      `INSERT INTO attestations (org_id, record_hash, attestation_json, created_at)
       VALUES (?, ?, ?, ?)`
    ).run(org_id, record_hash, JSON.stringify(attestation), new Date().toISOString());

    res.json({ ok: true });
  } catch (e: any) {
    if (e.code === "SQLITE_CONSTRAINT") {
      return res.status(409).json({ error: "attestation already exists for record" });
    }
    throw e;
  }
});

// Get attestation for a record
app.get("/api/v1/attest/:record_hash", (req, res) => {
  const org_id = (req as any).org_id;
  const { record_hash } = req.params;

  const row = db
    .prepare("SELECT attestation_json, created_at FROM attestations WHERE org_id = ? AND record_hash = ?")
    .get(org_id, record_hash) as any;

  if (!row) {
    return res.status(404).json({ error: "attestation not found" });
  }

  res.json({
    record_hash,
    attestation: JSON.parse(row.attestation_json),
    created_at: row.created_at,
  });
});

// Export records for audit (date range)
app.get("/api/v1/export", (req, res) => {
  const org_id = (req as any).org_id;
  const { start, end } = req.query;

  if (!start || !end) {
    return res.status(400).json({ error: "start and end query params required (ISO 8601)" });
  }

  // Check license
  const license = getLicense(org_id);
  if (!hasFeature(license, "paasn")) {
    return res.status(403).json({ error: "paasn feature not enabled for org" });
  }

  // Fetch attestations in range
  const rows = db
    .prepare(
      `SELECT record_hash, attestation_json, created_at
       FROM attestations
       WHERE org_id = ? AND created_at >= ? AND created_at <= ?
       ORDER BY created_at ASC`
    )
    .all(org_id, start, end) as any[];

  const records = rows.map((row) => ({
    record_hash: row.record_hash,
    attestation: JSON.parse(row.attestation_json),
    created_at: row.created_at,
  }));

  res.json({ org_id, start, end, count: records.length, records });
});

// Policy management: create/update policy
app.post("/api/v1/policies", (req, res) => {
  const org_id = (req as any).org_id;
  const { name, rules } = req.body;

  if (!name || !rules || !Array.isArray(rules)) {
    return res.status(400).json({ error: "name and rules (array) required" });
  }

  const policy: Policy = {
    org_id,
    name,
    version: 1, // will be auto-incremented
    rules,
    active: true,
  };

  const policy_id = upsertPolicy(db, policy);

  res.json({ ok: true, policy_id });
});

// Get active policies for org
app.get("/api/v1/policies", (req, res) => {
  const org_id = (req as any).org_id;

  const rows = db
    .prepare("SELECT * FROM policies WHERE org_id = ? AND active = 1 ORDER BY version DESC")
    .all(org_id) as any[];

  const policies = rows.map((row) => ({
    id: row.id,
    org_id: row.org_id,
    name: row.name,
    version: row.version,
    rules: JSON.parse(row.policy_json),
    created_at: row.created_at,
  }));

  res.json({ policies });
});

app.listen(PORT, () => {
  console.log(`PaaSN listening on :${PORT}`);
});

// --- License cache (in production: use Redis or similar) ---
const licenseCache = new Map<string, any>();

function getLicense(org_id: string) {
  // In production: fetch from billing service or cache
  // For now, return a mock license or check cache
  if (licenseCache.has(org_id)) {
    return licenseCache.get(org_id);
  }
  return null;
}

// Admin endpoint to set license (for testing)
app.post("/admin/license", (req, res) => {
  const { org_id, signed_license } = req.body;

  if (!org_id || !signed_license) {
    return res.status(400).json({ error: "org_id and signed_license required" });
  }

  if (!LICENSE_PUBKEY_B64) {
    return res.status(500).json({ error: "license verification not configured" });
  }

  const license = verifyLicense(signed_license as SignedLicense, LICENSE_PUBKEY_B64);
  if (!license) {
    return res.status(400).json({ error: "invalid license" });
  }

  if (license.org_id !== org_id) {
    return res.status(400).json({ error: "license org_id mismatch" });
  }

  licenseCache.set(org_id, license);

  res.json({ ok: true, license });
});
