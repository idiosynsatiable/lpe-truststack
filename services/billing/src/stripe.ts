import Stripe from "stripe";

export function stripeClient(secretKey: string) {
  return new Stripe(secretKey, {
    apiVersion: "2024-06-20",
    typescript: true,
  });
}
