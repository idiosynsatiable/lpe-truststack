import express from "express";
import dotenv from "dotenv";
import { openDb, Plan } from "./db.js";
import { stripeClient } from "./stripe.js";
import { makeWebhookHandler } from "./webhooks.js";
import { signLicense, LicenseToken } from "./licenses.js";

dotenv.config();

const PORT = Number(process.env.PORT || "8787");
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "";
const BILLING_DB = process.env.BILLING_DB || "./billing.sqlite";
const LICENSE_SIGNING_SEED_HEX = process.env.LICENSE_SIGNING_SEED_HEX || "";

if (!STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY required");
if (!STRIPE_WEBHOOK_SECRET) throw new Error("STRIPE_WEBHOOK_SECRET required");
if (!LICENSE_SIGNING_SEED_HEX) throw new Error("LICENSE_SIGNING_SEED_HEX required");

const db = openDb(BILLING_DB);
const stripe = stripeClient(STRIPE_SECRET_KEY);

const app = express();

// Stripe requires raw body for webhook verification:
app.post("/stripe/webhook", express.raw({ type: "application/json" }),
  makeWebhookHandler({
    stripe,
    webhookSecret: STRIPE_WEBHOOK_SECRET,
    db,
    onEvent: (event) => handleStripeEvent(event)
  })
);

// JSON endpoints:
app.use(express.json());

// Minimal “portal” endpoints (expand later)
app.get("/org/:org_id/license", (req, res) => {
  const org_id = req.params.org_id;
  const row = db.prepare("SELECT org_id, plan, seats, expires_at FROM orgs WHERE org_id=?").get(org_id) as any;
  if (!row) return res.status(404).json({ error: "org not found" });

  const now = new Date();
  const expires = row.expires_at ?? new Date(now.getTime() + 30*24*3600*1000).toISOString();

  const features = featuresForPlan(row.plan as Plan);

  const token: LicenseToken = {
    v: 1,
    org_id,
    plan: row.plan,
    seats: row.seats,
    features,
    issued_at: now.toISOString(),
    expires_at: expires,
  };

  const signed = signLicense(LICENSE_SIGNING_SEED_HEX, token);
  res.json(signed);
});

// Admin: create org manually (for early pilots)
app.post("/admin/org", (req, res) => {
  const { org_id, plan, seats, expires_at, stripe_customer_id } = req.body ?? {};
  if (!org_id || typeof org_id !== "string") return res.status(400).json({ error: "org_id required" });

  const p: Plan = (plan === "pro" || plan === "enterprise") ? plan : "free";
  const s = Number.isFinite(seats) ? Number(seats) : 1;

  db.prepare(`
    INSERT INTO orgs (org_id, created_at, stripe_customer_id, plan, seats, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(org_id) DO UPDATE SET plan=excluded.plan, seats=excluded.seats, expires_at=excluded.expires_at, stripe_customer_id=excluded.stripe_customer_id
  `).run(org_id, new Date().toISOString(), stripe_customer_id ?? null, p, s, expires_at ?? null);

  res.json({ ok: true, org_id, plan: p, seats: s });
});

app.listen(PORT, () => {
  console.log(`billing listening on :${PORT}`);
});

// --- Stripe event handling ---
// This starter maps subscription state → org entitlements.
// In production you’ll map Stripe customer metadata to org_id (or maintain a lookup table).
function handleStripeEvent(event: any) {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      upsertOrgFromSubscription(event.data.object);
      break;
    default:
      // ignore
      break;
  }
}

function upsertOrgFromSubscription(sub: any) {
  const customerId = sub.customer as string;
  // Recommended: set metadata.org_id on the Stripe customer or subscription.
  const org_id = sub.metadata?.org_id || sub.customer_metadata?.org_id;
  if (!org_id) {
    // Without org_id metadata we cannot bind entitlements.
    // For certifiable operation: require org_id metadata during checkout.
    return;
  }

  const status = sub.status as string;
  const plan: Plan = status === "active" ? "pro" : "free";
  const seats = inferSeats(sub);

  const currentPeriodEnd = sub.current_period_end
    ? new Date(sub.current_period_end * 1000).toISOString()
    : null;

  db.prepare(`
    INSERT INTO orgs (org_id, created_at, stripe_customer_id, plan, seats, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(org_id) DO UPDATE SET stripe_customer_id=excluded.stripe_customer_id, plan=excluded.plan, seats=excluded.seats, expires_at=excluded.expires_at
  `).run(org_id, new Date().toISOString(), customerId, plan, seats, currentPeriodEnd);
}

function inferSeats(sub: any): number {
  // For seat-based pricing, set quantity on subscription item.
  const item = sub.items?.data?.[0];
  const q = item?.quantity;
  if (typeof q === "number" && q > 0) return q;
  return 1;
}

function featuresForPlan(plan: Plan) {
  if (plan === "enterprise") {
    return { paasn: true, audit_engine: true, risk_engine: true, retention_days: 365 };
  }
  if (plan === "pro") {
    return { paasn: true, audit_engine: false, risk_engine: false, retention_days: 90 };
  }
  return { paasn: false, audit_engine: false, risk_engine: false, retention_days: 7 };
}
