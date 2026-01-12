import nacl from "tweetnacl";
import { decodeUTF8, encodeBase64 } from "tweetnacl-util";

export type LicenseFeatures = {
  paasn: boolean;
  audit_engine: boolean;
  risk_engine: boolean;
  retention_days: number;
};

export type LicenseToken = {
  v: 1;
  org_id: string;
  plan: "free" | "pro" | "enterprise";
  seats: number;
  features: LicenseFeatures;
  issued_at: string;
  expires_at: string;
  node_pubkey?: string; // optional binding
};

export function seedHexToUint8(seedHex: string): Uint8Array {
  if (seedHex.length !== 64) throw new Error("LICENSE_SIGNING_SEED_HEX must be 64 hex chars (32 bytes)");
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(seedHex.slice(i*2, i*2+2), 16);
  }
  return bytes;
}

export function signLicense(seedHex: string, token: LicenseToken) {
  const seed = seedHexToUint8(seedHex);
  const keypair = nacl.sign.keyPair.fromSeed(seed);

  const payload = JSON.stringify(token);
  const payloadBytes = decodeUTF8(payload);
  const sigBytes = nacl.sign.detached(payloadBytes, keypair.secretKey);

  return {
    payload_b64: encodeBase64(payloadBytes),
    sig_b64: encodeBase64(sigBytes),
    pub_b64: encodeBase64(keypair.publicKey),
    token_json: payload
  };
}
