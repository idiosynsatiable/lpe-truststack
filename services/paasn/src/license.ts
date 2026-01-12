import nacl from "tweetnacl";
import { decodeUTF8, decodeBase64 } from "tweetnacl-util";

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
  node_pubkey?: string;
};

export type SignedLicense = {
  payload_b64: string;
  sig_b64: string;
  pub_b64: string;
  token_json: string;
};

/**
 * Verify a signed license token
 * @param signedLicense The signed license object from billing service
 * @param trustedPubkeyB64 The trusted public key from billing service (must be configured)
 * @returns The verified license token or null if invalid
 */
export function verifyLicense(
  signedLicense: SignedLicense,
  trustedPubkeyB64: string
): LicenseToken | null {
  try {
    // Verify the public key matches our trusted key
    if (signedLicense.pub_b64 !== trustedPubkeyB64) {
      console.error("License public key mismatch");
      return null;
    }

    const payloadBytes = decodeBase64(signedLicense.payload_b64);
    const sigBytes = decodeBase64(signedLicense.sig_b64);
    const pubkeyBytes = decodeBase64(signedLicense.pub_b64);

    // Verify signature
    const valid = nacl.sign.detached.verify(payloadBytes, sigBytes, pubkeyBytes);
    if (!valid) {
      console.error("License signature verification failed");
      return null;
    }

    // Parse and validate token
    const token: LicenseToken = JSON.parse(signedLicense.token_json);

    // Check expiration
    const now = new Date();
    const expires = new Date(token.expires_at);
    if (now > expires) {
      console.error("License expired");
      return null;
    }

    return token;
  } catch (e) {
    console.error("License verification error:", e);
    return null;
  }
}

/**
 * Check if a feature is enabled for an org
 */
export function hasFeature(token: LicenseToken | null, feature: keyof LicenseFeatures): boolean {
  if (!token) return false;
  const value = token.features[feature];
  return typeof value === "boolean" ? value : false;
}
