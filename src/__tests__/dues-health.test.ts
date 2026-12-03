import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ enabled: vi.fn(), config: vi.fn(), query: vi.fn(), campaign: vi.fn() }));
vi.mock("@/lib/zeffy-dues", () => ({ zeffyDuesEnabled: mocks.enabled, getZeffyDuesConfig: mocks.config }));
vi.mock("@/lib/zeffy", () => ({ verifyDuesCampaign: mocks.campaign }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({
  from: (table: string) => ({ select: () => ({ limit: () => ({ abortSignal: () => mocks.query(table) }) }) }),
}) }));

beforeEach(() => {
  vi.resetModules(); vi.resetAllMocks();
  mocks.enabled.mockReturnValue(true); mocks.config.mockReturnValue({ year: 2027, cents: 5500 });
  mocks.query.mockResolvedValue({ error: null }); mocks.campaign.mockResolvedValue(undefined);
});

describe("dues readiness", () => {
  it("checks both private tables and the Zeffy campaign, coalescing concurrent probes", async () => {
    const { checkDuesReadiness } = await import("@/lib/dues-health");
    expect(await Promise.all([checkDuesReadiness(), checkDuesReadiness()])).toEqual([true, true]);
    expect(mocks.query.mock.calls.map(call => call[0])).toEqual(["zeffy_dues_registrations", "zeffy_dues_memberships"]);
    expect(mocks.campaign).toHaveBeenCalledOnce();
    expect(await checkDuesReadiness()).toBe(true);
    expect(mocks.campaign).toHaveBeenCalledOnce();
  });
  it("fails when dues are disabled without probing the provider", async () => {
    mocks.enabled.mockReturnValue(false);
    const { checkDuesReadiness } = await import("@/lib/dues-health");
    expect(await checkDuesReadiness()).toBe(false); expect(mocks.campaign).not.toHaveBeenCalled();
  });
  it("fails when the database or provider is unavailable", async () => {
    mocks.query.mockResolvedValueOnce({ error: { message: "private database detail" } });
    const first = await import("@/lib/dues-health");
    expect(await first.checkDuesReadiness()).toBe(false);
    vi.resetModules(); mocks.campaign.mockRejectedValueOnce(new Error("private provider detail"));
    const second = await import("@/lib/dues-health");
    expect(await second.checkDuesReadiness()).toBe(false);
  });
  it("returns only a generic no-store readiness marker", async () => {
    mocks.query.mockResolvedValue({ error: { message: "private database detail" } });
    const { GET } = await import("@/app/api/health/dues/route");
    const response = await GET();
    expect(response.status).toBe(503); expect(await response.json()).toEqual({ status: "unavailable" });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
