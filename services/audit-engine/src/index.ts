import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { generateEvidenceBundle, mapLPERecordsToEvidence } from "./bundle.js";
import { SOC2_MAPPINGS } from "./soc2-mapping.js";

dotenv.config();

const PORT = Number(process.env.PORT || "8789");
const OUTPUT_DIR = process.env.OUTPUT_DIR || "./bundles";
const LPE_EXPORT_DIR = process.env.LPE_EXPORT_DIR || "./lpe_exports";

// Ensure output directories exist
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(LPE_EXPORT_DIR, { recursive: true });

const app = express();
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "audit-engine" });
});

// Get SOC2 mapping reference
app.get("/api/v1/soc2/mappings", (req, res) => {
  res.json({ mappings: SOC2_MAPPINGS });
});

// Generate evidence bundle
app.post("/api/v1/bundle/generate", async (req, res) => {
  const { org_id, start_date, end_date, lpe_records, attachments } = req.body;

  if (!org_id || !start_date || !end_date || !lpe_records) {
    return res.status(400).json({
      error: "org_id, start_date, end_date, and lpe_records required",
    });
  }

  try {
    // Map LPE records to evidence records with SOC2 criteria
    const evidence_records = mapLPERecordsToEvidence(lpe_records);

    // Generate bundle
    const bundle_path = await generateEvidenceBundle(
      org_id,
      start_date,
      end_date,
      evidence_records,
      attachments || [],
      OUTPUT_DIR
    );

    const bundle_name = path.basename(bundle_path);

    res.json({
      ok: true,
      bundle_name,
      bundle_path,
      record_count: evidence_records.length,
      soc2_coverage: [
        ...new Set(evidence_records.flatMap((r) => r.soc2_criteria)),
      ].sort(),
    });
  } catch (e: any) {
    console.error("Bundle generation error:", e);
    res.status(500).json({ error: e.message });
  }
});

// Download bundle
app.get("/api/v1/bundle/download/:bundle_name", (req, res) => {
  const { bundle_name } = req.params;

  // Sanitize filename
  if (!/^[a-zA-Z0-9_-]+\.zip$/.test(bundle_name)) {
    return res.status(400).json({ error: "invalid bundle name" });
  }

  const bundle_path = path.join(OUTPUT_DIR, bundle_name);

  if (!fs.existsSync(bundle_path)) {
    return res.status(404).json({ error: "bundle not found" });
  }

  res.download(bundle_path);
});

// List available bundles
app.get("/api/v1/bundle/list", (req, res) => {
  const files = fs.readdirSync(OUTPUT_DIR).filter((f) => f.endsWith(".zip"));

  const bundles = files.map((f) => {
    const stats = fs.statSync(path.join(OUTPUT_DIR, f));
    return {
      name: f,
      size: stats.size,
      created_at: stats.birthtime.toISOString(),
    };
  });

  res.json({ bundles });
});

// Evidence index: list all evidence types and their SOC2 mappings
app.get("/api/v1/evidence/index", (req, res) => {
  const index = SOC2_MAPPINGS.map((m) => ({
    criterion: m.criterion,
    control_objective: m.control_objective,
    evidence_types: m.evidence_types,
  }));

  res.json({ index });
});

app.listen(PORT, () => {
  console.log(`Audit Engine listening on :${PORT}`);
});
