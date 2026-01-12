import type { Request, Response } from "express";
import type Database from "better-sqlite3";
import Stripe from "stripe";

export function makeWebhookHandler(opts: {
  stripe: Stripe;
  webhookSecret: string;
  db: Database;
  onEvent: (event: Stripe.Event) => void;
}) {
  const { stripe, webhookSecret, db, onEvent } = opts;

  return (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"];
    if (!sig || typeof sig !== "string") {
      res.status(400).send("missing stripe-signature");
      return;
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (e: any) {
      res.status(400).send(`webhook signature verify failed: ${e?.message ?? e}`);
      return;
    }

    // Idempotency: store event id
    const already = db.prepare("SELECT stripe_event_id FROM webhook_events WHERE stripe_event_id=?")
      .get(event.id);
    if (already) {
      res.status(200).json({ ok: true, duplicate: true });
      return;
    }
    db.prepare("INSERT INTO webhook_events (stripe_event_id, received_at) VALUES (?, ?)")
      .run(event.id, new Date().toISOString());

    try {
      onEvent(event);
    } catch (e: any) {
      res.status(500).send(`handler error: ${e?.message ?? e}`);
      return;
    }

    res.status(200).json({ ok: true });
  };
}
