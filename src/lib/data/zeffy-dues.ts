import "server-only";
import type { User } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getZeffyDuesConfig, type DuesRegistration } from "@/lib/zeffy-dues";
import { zeffyGet, zeffyList, type ZeffyPayment } from "@/lib/zeffy";

export function verifiedDuesEmail(user: Pick<User, "email" | "email_confirmed_at"> | null) {
  return user?.email_confirmed_at && user.email ? user.email.trim().toLowerCase() : null;
}

export async function saveDuesRegistration(registration: DuesRegistration, userId: string | null, year: number) {
  // An attempt is immutable. Retrying cannot overwrite another payer's details.
  const { error } = await getSupabaseAdmin().from("zeffy_dues_registrations").upsert({
    id: registration.attemptId, user_id: userId, membership_year: year,
    member_name: registration.name, member_email: registration.email, mailing_address: registration.address,
  }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw new Error("Unable to save membership details");
}

export async function getZeffyDuesStatus(userId: string, year: number) {
  const { data, error } = await getSupabaseAdmin().from("zeffy_dues_memberships")
    .select("id, verified_at").eq("user_id", userId).eq("membership_year", year)
    .eq("paid", true).limit(1);
  if (error) throw new Error("Unable to read membership status");
  return { paid: Boolean(data?.length), verifiedAt: data?.[0]?.verified_at as string | undefined };
}

/** Match member-level email, never just the buyer of a family or group purchase. */
export function eligibleDuesItems(payment: ZeffyPayment, email: string, config: NonNullable<ReturnType<typeof getZeffyDuesConfig>>, linkedIds: ReadonlySet<string> = new Set()) {
  if (payment.campaign_id !== config.campaignId || payment.type !== "online" ||
      payment.status !== "succeeded" || payment.currency !== "usd" || payment.refund_status !== "none" ||
      payment.dispute || !Number.isFinite(payment.created) || payment.created < config.start || payment.created >= config.end ||
      !Number.isSafeInteger(payment.amount) || payment.amount < config.cents || !Array.isArray(payment.items)) return [];
  return payment.items.filter(item => item.type === "ticket" && item.rate_id === config.rateId &&
    item.currency === "usd" && item.amount === config.cents &&
    (linkedIds.has(item.id) || (Array.isArray(item.questions) && item.questions.some(question => question.type === "email" &&
      typeof question.answer === "string" && question.answer.trim().toLowerCase() === email))));
}

export async function syncZeffyDues(user: User) {
  const email = verifiedDuesEmail(user);
  const config = getZeffyDuesConfig();
  if (!email || !config) throw new Error("A verified account email is required");
  const db = getSupabaseAdmin();
  const { data: previous, error: readError } = await db.from("zeffy_dues_memberships")
    .select("id, payment_id").eq("user_id", user.id).eq("membership_year", config.year);
  if (readError) throw new Error("Unable to read membership status");

  // Re-read already linked payments so refunds and disputes revoke the paid marker.
  const payments = new Map<string, ZeffyPayment>();
  for (const row of previous ?? []) {
    if (!payments.has(row.payment_id)) {
      payments.set(row.payment_id, await zeffyGet<ZeffyPayment>(`/payments/${row.payment_id}`));
    }
  }
  const contacts = await zeffyList<{ id: string }>("/contacts", { email });
  for (const contact of contacts) {
    const found = await zeffyList<ZeffyPayment>("/payments", {
      contact: contact.id, campaign: config.campaignId,
      "created[gte]": String(config.start), "created[lt]": String(config.end),
    });
    for (const payment of found) payments.set(payment.id, payment);
  }
  const verifiedAt = new Date().toISOString();
  // Keep established ownership if the member later changes their account email.
  const linkedIds = new Set<string>((previous ?? []).map(row => row.id));
  const eligible = [...payments.values()].flatMap(payment => eligibleDuesItems(payment, email, config, linkedIds)
    .map(item => ({ id: item.id, payment_id: payment.id, user_id: user.id,
      membership_year: config.year, amount_cents: item.amount, paid: true, verified_at: verifiedAt })));

  // First revoke stale rows for THIS account, then restore only API-verified items.
  // A failed write never reports a successful refresh.
  const { error: revokeError } = await db.from("zeffy_dues_memberships")
    .update({ paid: false, verified_at: verifiedAt }).eq("user_id", user.id).eq("membership_year", config.year);
  if (revokeError) throw new Error("Unable to update membership status");
  if (eligible.length) {
    // The SQL function prevents one Zeffy membership item from being claimed by two accounts.
    const { error } = await db.rpc("record_zeffy_dues_memberships", { p_rows: eligible });
    if (error) throw new Error("Unable to record verified membership");
  }
  return { paid: Boolean(eligible.length), verifiedAt };
}
