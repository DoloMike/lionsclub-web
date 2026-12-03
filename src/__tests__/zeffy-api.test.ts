import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/env", () => ({ env: { zeffy: { apiKey: "test-private-key" } } }));
vi.mock("@/lib/dues-request-limit", () => ({ allowDuesRequest: () => true }));
import { verifyDuesCampaign, zeffyGet, zeffyList } from "@/lib/zeffy";
const fetchMock = vi.fn();
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal("fetch", fetchMock); });
describe("server-only Zeffy API client", () => {
  it("authenticates only fixed API paths, disables caching, and refuses redirects", async () => {
    fetchMock.mockResolvedValue(new Response('{}'));
    await zeffyGet("/campaigns/test");
    expect(fetchMock).toHaveBeenCalledWith(expect.objectContaining({ hostname: "api.zeffy.com" }), expect.objectContaining({
      cache: "no-store", redirect: "error", headers: { Authorization: "Bearer test-private-key" },
    }));
    await expect(zeffyGet("//untrusted.example/key")).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("follows all list pages with the documented cursor", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: "one" }], has_more: true, next_cursor: "one" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: "two" }], has_more: false, next_cursor: null })));
    expect(await zeffyList("/payments", { campaign: "campaign" })).toEqual([{ id: "one" }, { id: "two" }]);
    expect(fetchMock.mock.calls[1][0].searchParams.get("starting_after")).toBe("one");
  });
  it("fails instead of accepting incomplete pagination or leaking error bodies", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: [], has_more: true, next_cursor: null })));
    await expect(zeffyList("/contacts", {})).rejects.toThrow("manual reconciliation");
    fetchMock.mockResolvedValueOnce(new Response("private donor data", { status: 500 }));
    await expect(zeffyGet("/payments")).rejects.toThrow("Unable to verify Zeffy data");
  });
  it("requires the configured campaign rate and amount before presenting payment", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ status: "active", is_archived: false, currency: "usd", rates: [{ id: "rate", amount: 6000, currency: "usd", is_pay_what_you_can: false }] })));
    await expect(verifyDuesCampaign({ campaignId: "campaign", rateId: "rate", cents: 5500 })).rejects.toThrow("needs review");
  });
  it("requires member name, email and address questions for the configured rate", async () => {
    const campaign = { status: "active", is_archived: false, currency: "usd",
      rates: [{ id: "rate", amount: 5500, currency: "usd", is_pay_what_you_can: false }],
      questions: [{ type: "name", required: true, scope: "per_ticket", rate_ids: ["rate"] },
        { type: "email", required: false, scope: "per_ticket", rate_ids: ["rate"] },
        { type: "address", required: true, scope: "per_ticket", rate_ids: ["rate"] }] };
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(campaign)));
    await expect(verifyDuesCampaign({ campaignId: "campaign", rateId: "rate", cents: 5500 })).rejects.toThrow("needs review");
    campaign.questions[1].required = true;
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(campaign)));
    await expect(verifyDuesCampaign({ campaignId: "campaign", rateId: "rate", cents: 5500 })).resolves.toBeUndefined();
  });
});
