import { env, isStripeWebhookConfigured, isSupabaseConfigured } from "@/lib/env";

export const duesKind = "annual_membership_dues";
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getDuesConfig() {
  const year = Number(env.dues.year);
  const cents = Number(env.dues.cents);
  if (!Number.isInteger(year) || year < 2026 || year > 2099 ||
      !/^\d+$/.test(env.dues.cents) || !Number.isSafeInteger(cents) ||
      cents < 50 || cents > 99999999) return null;
  return { year, cents };
}

export function duesCheckoutEnabled() {
  return Boolean(getDuesConfig() && env.dues.enabled &&
    isStripeWebhookConfigured() && isSupabaseConfigured());
}

export function formatDues(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}
