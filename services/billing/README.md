# LPE Billing Service

Stripe-based billing with offline-verifiable Ed25519-signed license tokens.

## Features

- **Stripe Billing**: Subscription management (Pro monthly, Enterprise annual)
- **Customer Portal**: Stripe-hosted portal for plan management
- **Webhook Handling**: Signature verification + idempotency
- **License Tokens**: Offline-verifiable Ed25519 signatures
- **Entitlement Mapping**: Org → Plan → Features

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your Stripe keys
```

### 3. Generate license signing key

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy output to LICENSE_SIGNING_SEED_HEX in .env
```

### 4. Configure Stripe

1. Create products in Stripe Dashboard:
   - **Pro**: Monthly subscription, seat-based pricing
   - **Enterprise**: Annual subscription, custom pricing

2. Set up webhook endpoint:
   - URL: `https://your-domain.com/stripe/webhook`
   - Events: `customer.subscription.*`
   - Copy webhook secret to `STRIPE_WEBHOOK_SECRET`

3. Add `org_id` metadata to customers/subscriptions during checkout

### 5. Run service

```bash
npm run dev  # Development
npm run build && npm start  # Production
```

## API Endpoints

### `GET /org/:org_id/license`

Fetch signed license token for an org.

**Response:**
```json
{
  "payload_b64": "...",
  "sig_b64": "...",
  "pub_b64": "...",
  "token_json": "{...}"
}
```

### `POST /admin/org`

Manually create/update an org (for pilots/testing).

**Request:**
```json
{
  "org_id": "acme-corp",
  "plan": "pro",
  "seats": 10,
  "expires_at": "2026-12-31T23:59:59Z",
  "stripe_customer_id": "cus_..."
}
```

### `POST /stripe/webhook`

Stripe webhook handler (signature verified, idempotent).

## License Token Format

```json
{
  "v": 1,
  "org_id": "acme-corp",
  "plan": "pro",
  "seats": 10,
  "features": {
    "paasn": true,
    "audit_engine": false,
    "risk_engine": false,
    "retention_days": 90
  },
  "issued_at": "2026-01-11T...",
  "expires_at": "2026-02-11T...",
  "node_pubkey": "..." // optional node binding
}
```

## Entitlement Checks

PaaSN and other services verify licenses using `LICENSE_PUBKEY_B64` (public key derived from signing seed).

## Testing

```bash
# Test webhook with Stripe CLI
stripe listen --forward-to localhost:8787/stripe/webhook
stripe trigger customer.subscription.created
```
