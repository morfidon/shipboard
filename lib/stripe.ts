import "server-only";
import Stripe from "stripe";
import { required } from "@/lib/env";
import { PORTAL_CONFIGURATION_TAG, PRO_PRICE_LOOKUP_KEY } from "@/lib/plans";

let client: Stripe | undefined;

// The Stripe client, made on first use. In development, a missing key only
// breaks the payment buttons. Production checks it when the server starts.
export function stripe() {
  // A slow Stripe must not hold our locks for long: each request gets 5
  // seconds at most, and one more try.
  client ??= new Stripe(required("STRIPE_SECRET_KEY"), {
    timeout: 5_000,
    maxNetworkRetries: 1,
  });
  return client;
}

// The secret Stripe signs our webhook events with. stripe listen prints one
// for local work; a deployed endpoint has its own.
export function webhookSecret() {
  return required("STRIPE_WEBHOOK_SECRET");
}

// The Pro price, found by its lookup key, so no price id lives in our code.
export async function proPriceId() {
  const prices = await stripe().prices.list({
    lookup_keys: [PRO_PRICE_LOOKUP_KEY],
    active: true,
  });
  const price = prices.data[0];
  if (!price) {
    throw new Error(
      "No Pro price in this Stripe account. Run pnpm stripe:setup.",
    );
  }
  return price.id;
}

// Our Customer Portal settings, found by the tag in their metadata.
export async function portalConfigurationId() {
  const configurations = await stripe().billingPortal.configurations.list({
    active: true,
    limit: 100,
  });
  const ours = configurations.data.find(
    (configuration) => configuration.metadata?.app === PORTAL_CONFIGURATION_TAG,
  );
  if (!ours) {
    throw new Error(
      "No Customer Portal settings in this Stripe account. Run pnpm stripe:setup.",
    );
  }
  return ours.id;
}
