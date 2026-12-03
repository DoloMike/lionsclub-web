import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  env: { dues: { enabled: true, year: "2027", cents: "5500", periodStart: "2026-07-01T00:00:00Z", periodEnd: "2027-07-01T00:00:00Z" },
    zeffy: { apiKey: "test", campaignId: "campaign", rateId: "membership", campaignUrl: "https://www.zeffy.com/ticketing/dues" } },
  list: vi.fn(), get: vi.fn(), rpc: vi.fn(), from: vi.fn(),
}));
vi.mock("@/lib/env", () => ({ env: mocks.env, isSupabaseConfigured: () => true }));
vi.mock("@/lib/zeffy", () => ({ zeffyGet: mocks.get, zeffyList: mocks.list }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: mocks.from, rpc: mocks.rpc }) }));
import { eligibleDuesItems, syncZeffyDues, verifiedDuesEmail } from "@/lib/data/zeffy-dues";
import { getZeffyDuesConfig, parseDuesRegistration, zeffyDuesEnabled } from "@/lib/zeffy-dues";
import type { ZeffyPayment } from "@/lib/zeffy";
const email = "member@example.com";
const user = { id: "test-user", email, email_confirmed_at: "2026-12-01" } as User;
const config = () => getZeffyDuesConfig()!;
function payment(overrides: Partial<ZeffyPayment> = {}): ZeffyPayment {
  return { id: "payment", campaign_id: "campaign", created: Date.parse("2026-12-03T00:00:00Z") / 1000,
    amount: 5500, currency: "usd", status: "succeeded", type: "online", refund_status: "none", dispute: null,
    buyer: { email }, items: [{ id: "item", type: "ticket", rate_id: "membership", amount: 5500, currency: "usd",
      questions: [{ type: "email", answer: email }] }], ...overrides };
}
beforeEach(() => { vi.resetAllMocks(); mocks.env.dues.periodEnd = "2027-07-01T00:00:00Z"; });
describe("Zeffy membership attribution", () => {
  it("enables checkout only during the configured payment window", () => {
    const now = vi.spyOn(Date, "now");
    try {
      now.mockReturnValue(config().start * 1000 - 1); expect(zeffyDuesEnabled()).toBe(false);
      now.mockReturnValue(config().start * 1000); expect(zeffyDuesEnabled()).toBe(true);
      now.mockReturnValue(config().end * 1000); expect(zeffyDuesEnabled()).toBe(false);
    } finally { now.mockRestore(); }
  });
  it("accepts only the matching individual membership email, not just a matching buyer", () => {
    expect(eligibleDuesItems(payment(), email, config())).toHaveLength(1);
    const order = payment(); order.items[0].questions = [{ type: "email", answer: "family@example.com" }];
    expect(eligibleDuesItems(order, email, config())).toEqual([]);
    order.items[0].questions = [];
    expect(eligibleDuesItems(order, email, config())).toEqual([]);
  });
  it.each([{ status: "pending" }, { refund_status: "partial" }, { refund_status: "full" }, { dispute: {} },
    { type: "manual" }, { currency: "cad" }, { amount: 1 }, { campaign_id: "other" }, { created: 0 }])(
    "rejects an ineligible payment: %o", overrides => expect(eligibleDuesItems(payment(overrides), email, config())).toEqual([]));
  it("rejects the wrong rate, price and end boundary", () => {
    const order = payment(); order.items[0].rate_id = "donation";
    expect(eligibleDuesItems(order, email, config())).toEqual([]);
    order.items[0].rate_id = "membership"; order.items[0].amount = 5400;
    expect(eligibleDuesItems(order, email, config())).toEqual([]);
    expect(eligibleDuesItems(payment({ created: config().end }), email, config())).toEqual([]);
  });
  it("preserves established item ownership after an account email change, still rejecting refunds", () => {
    expect(eligibleDuesItems(payment(), "new@example.com", config(), new Set(["item"]))).toHaveLength(1);
    expect(eligibleDuesItems(payment({ refund_status: "full" }), "new@example.com", config(), new Set(["item"]))).toEqual([]);
  });
  it("requires email confirmation and an explicit unambiguous payment window", () => {
    expect(verifiedDuesEmail(user)).toBe(email);
    expect(verifiedDuesEmail({ email, email_confirmed_at: undefined })).toBeNull();
    mocks.env.dues.periodEnd = "2026-07-01";
    expect(getZeffyDuesConfig()).toBeNull();
  });
  it("requires a complete registration and discards client-supplied membership status", () => {
    const fields = { attemptId: "a71d44f1-bec4-412e-9ee6-d03ff6ec666a", name: "Test Member", email,
      line1: "Example Street", city: "Lewisport", state: "KY", postal_code: "42351", country: "us", paid: true };
    expect(parseDuesRegistration(fields)).not.toHaveProperty("paid");
    expect(parseDuesRegistration({ ...fields, postal_code: "" })).toBeNull();
  });
  it("records API-confirmed items against server identity and revokes stale status", async () => {
    const read = { select: () => read, eq: () => read, then: (resolve: (value: unknown) => unknown) => resolve({ data: [], error: null }) };
    const update = { update: vi.fn(() => update), eq: () => update, then: (resolve: (value: unknown) => unknown) => resolve({ error: null }) };
    mocks.from.mockReturnValueOnce(read).mockReturnValueOnce(update);
    mocks.list.mockResolvedValueOnce([{ id: "contact" }]).mockResolvedValueOnce([payment()]);
    mocks.rpc.mockResolvedValue({ error: null });
    expect((await syncZeffyDues(user)).paid).toBe(true);
    expect(update.update).toHaveBeenCalledWith(expect.objectContaining({ paid: false }));
    expect(mocks.rpc).toHaveBeenCalledWith("record_zeffy_dues_memberships", { p_rows: [expect.objectContaining({ id: "item", user_id: user.id, membership_year: 2027 })] });
  });
  it("does not revoke saved status when the API is unavailable", async () => {
    const read = { select: () => read, eq: () => read, then: (resolve: (value: unknown) => unknown) => resolve({ data: [], error: null }) };
    mocks.from.mockReturnValue(read); mocks.list.mockRejectedValue(new Error("network"));
    await expect(syncZeffyDues(user)).rejects.toThrow("network");
    expect(mocks.from).toHaveBeenCalledTimes(1); expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
