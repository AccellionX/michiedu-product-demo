import Stripe from "stripe";
import { hasStripeCredentials } from "@/lib/config";

let stripeSingleton: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!hasStripeCredentials()) return null;
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      typescript: true,
    });
  }
  return stripeSingleton;
}

export function stripeMode(): "test" | "simulation" {
  return hasStripeCredentials() ? "test" : "simulation";
}
