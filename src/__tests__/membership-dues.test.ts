import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
const upsert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: () => ({ from: () => ({ upsert }) }),
}));
import { recordPaidDues } from "@/lib/data/membership-dues";

const memberId = "a71d44f1-bec4-412e-9ee6-d03ff6ec666a";
function paidSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_dues", mode: "payment", payment_status: "paid", currency: "usd",
    amount_total: 5500, payment_intent: "pi_dues",
    metadata: { payment_kind: "annual_membership_dues", membership_year: "2027", expected_amount_cents: "5500", member_user_id: memberId },
    customer_details: { individual_name: "Test Member", email: "member@example.com", address: {
      line1: "Example Street", city: "Lewisport", state: "KY", postal_code: "42351", country: "US",
    } },
    ...overrides,
  } as unknown as Stripe.Checkout.Session;
}
beforeEach(() => {
  upsert.mockReset();
  upsert.mockResolvedValue({ error: null });
});
describe("recording dues payments", () => {
  it("stores a verified payment idempotently with the captured contact details and account", async () => {
    await recordPaidDues(paidSession());
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      stripe_checkout_session_id: "cs_test_dues", membership_year: 2027,
      user_id: memberId, payer_name: "Test Member", payer_email: "member@example.com",
      billing_address: expect.objectContaining({ postal_code: "42351" }),
    }), { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true });
  });
  it("records guests without assigning membership by their email address", async () => {
    const session = paidSession();
    delete session.metadata!.member_user_id;
    await recordPaidDues(session);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: null }), expect.any(Object));
  });
  it.each([{ payment_status: "unpaid" }, { amount_total: 1 }, { currency: "eur" }, { customer_details: null }])(
    "rejects incomplete or unexpected sessions: %o", async overrides => {
      await expect(recordPaidDues(paidSession(overrides))).rejects.toThrow();
      expect(upsert).not.toHaveBeenCalled();
    }
  );
  it("propagates a retryable failure when recording fails", async () => {
    upsert.mockResolvedValueOnce({ error: { message: "database unavailable" } });
    await expect(recordPaidDues(paidSession())).rejects.toThrow("Unable to record");
  });
});
