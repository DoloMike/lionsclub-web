import "server-only";
import type Stripe from "stripe";
import { duesKind, uuidPattern } from "@/lib/dues";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function ensureDuesLedgerAvailable() {
  const { error } = await getSupabaseAdmin()
    .from("membership_dues_payments")
    .select("stripe_checkout_session_id")
    .limit(0);
  if (error) throw new Error("Dues ledger is unavailable");
}

export async function hasPaidDues(userId: string, year: number) {
  const { data, error } = await getSupabaseAdmin()
    .from("membership_dues_payments")
    .select("stripe_checkout_session_id")
    .eq("user_id", userId)
    .eq("membership_year", year)
    .limit(1);
  if (error) throw new Error("Unable to check dues status");
  return Boolean(data?.length);
}

export async function recordPaidDues(session: Stripe.Checkout.Session) {
  const metadata = session.metadata;
  const year = Number(metadata?.membership_year);
  const amount = session.amount_total;
  const userId = metadata?.member_user_id || null;
  const details = session.customer_details;
  const name = details?.individual_name || details?.name;
  const address = details?.address;
  if (metadata?.payment_kind !== duesKind || session.mode !== "payment" ||
      session.payment_status !== "paid" || session.currency !== "usd" ||
      !Number.isInteger(year) || year < 2026 || year > 2099 ||
      !amount || !Number.isSafeInteger(amount) || amount < 50 ||
      String(amount) !== metadata.expected_amount_cents ||
      (userId && !uuidPattern.test(userId)) ||
      !details?.email || !name || !address?.line1 || !address.country) {
    throw new Error("Paid dues session did not contain the expected fields");
  }
  const { error } = await getSupabaseAdmin().from("membership_dues_payments").upsert({
    stripe_checkout_session_id: session.id,
    stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
    membership_year: year,
    amount_cents: amount,
    user_id: userId,
    payer_name: name,
    payer_email: details.email,
    billing_address: address,
  }, { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true });
  if (error) throw new Error("Unable to record paid dues");
}
