import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  user: vi.fn(), save: vi.fn(), verify: vi.fn(),
  env: { appUrl: "https://club.example", dues: { enabled: true, year: "2027", cents: "5500", periodStart: "2026-07-01T00:00:00Z", periodEnd: "2027-07-01T00:00:00Z" },
    zeffy: { apiKey: "test-key", campaignId: "campaign", rateId: "rate", campaignUrl: "https://www.zeffy.com/ticketing/club-dues" } },
}));
vi.mock("@/lib/env", () => ({ env: mocks.env, isSupabaseConfigured: () => true }));
vi.mock("@/lib/auth/get-session", () => ({ getSessionUser: mocks.user }));
vi.mock("@/lib/data/zeffy-dues", () => ({ saveDuesRegistration: mocks.save,
  verifiedDuesEmail: (user: { email: string; email_confirmed_at?: string } | null) => user?.email_confirmed_at ? user.email : null }));
vi.mock("@/lib/zeffy", () => ({ verifyDuesCampaign: mocks.verify }));
vi.mock("@/lib/dues-request-limit", () => ({ allowDuesRequest: () => true }));
import { POST } from "@/app/api/checkout/dues/route";
const id = "a71d44f1-bec4-412e-9ee6-d03ff6ec666a";
const details = { attemptId: id, name: "Test Member", email: "member@example.com", line1: "123 Test Street", line2: "", city: "Lewisport", state: "KY", postal_code: "42351", country: "US" };
function request(body: object = details, origin = "https://club.example") {
  return new Request("https://club.example/api/checkout/dues", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
}
beforeEach(() => {
  vi.resetAllMocks(); mocks.user.mockResolvedValue(null); mocks.save.mockResolvedValue(undefined);
  mocks.verify.mockResolvedValue(undefined); mocks.env.dues.enabled = true;
});
describe("Zeffy dues registration", () => {
  it("lets guests save required details and uses the configured campaign and membership year", async () => {
    const response = await POST(request({ ...details, year: 2099, cents: 1, userId: id }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: mocks.env.zeffy.campaignUrl });
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ email: details.email,
      address: expect.objectContaining({ postal_code: "42351" }) }), null, 2027);
    expect(mocks.verify).toHaveBeenCalledWith(expect.objectContaining({ cents: 5500, campaignId: "campaign" }));
  });
  it("links registrations using server identity and verified account email", async () => {
    mocks.user.mockResolvedValue({ id, email: details.email, email_confirmed_at: "2026-12-01" });
    expect((await POST(request())).status).toBe(200);
    expect(mocks.save).toHaveBeenCalledWith(expect.any(Object), id, 2027);
    expect((await POST(request({ ...details, email: "someone@example.com" }))).status).toBe(400);
    mocks.user.mockResolvedValue({ id, email: details.email });
    expect((await POST(request())).status).toBe(400);
    expect(mocks.save).toHaveBeenCalledTimes(1);
  });
  it("rejects cross-origin, incomplete and honeypot submissions before saving", async () => {
    expect((await POST(request(details, "https://other.example"))).status).toBe(403);
    expect((await POST(request({ ...details, line1: "" }))).status).toBe(400);
    expect((await POST(request({ ...details, website: "spam" }))).status).toBe(400);
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("fails closed on changed Zeffy pricing, unavailable storage, or disabled checkout", async () => {
    mocks.verify.mockRejectedValueOnce(new Error("price changed"));
    expect((await POST(request())).status).toBe(502); expect(mocks.save).not.toHaveBeenCalled();
    mocks.save.mockRejectedValueOnce(new Error("DB unavailable"));
    expect((await POST(request())).status).toBe(502);
    mocks.env.dues.enabled = false;
    expect((await POST(request())).status).toBe(503);
  });
});
