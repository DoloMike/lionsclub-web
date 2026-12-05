import { beforeEach, describe, expect, it, vi } from "vitest";
const { session, assertAdmin, list, config } = vi.hoisted(() => ({
  session: vi.fn(), assertAdmin: vi.fn(), list: vi.fn(), config: vi.fn(),
}));
vi.mock("@/lib/auth/get-session", () => ({ getSessionAdmin: session }));
vi.mock("@/lib/auth/assert-admin", () => ({ assertAdmin }));
vi.mock("@/lib/zeffy", () => ({ zeffyList: list }));
vi.mock("@/lib/zeffy-dues", () => ({ getZeffyDuesConfig: config }));

describe("admin dues authorization", () => {
  beforeEach(() => vi.resetAllMocks());
  it("never calls Zeffy when the data reader is forbidden", async () => {
    assertAdmin.mockRejectedValue(new Error("Forbidden"));
    const { getAdminDuesPayments } = await import("@/lib/data/admin-dues");
    await expect(getAdminDuesPayments()).rejects.toThrow("Forbidden");
    expect(list).not.toHaveBeenCalled();
  });
});

describe("dues CSV route", () => {
  beforeEach(() => vi.resetAllMocks());
  it("denies guests and non-admin sessions before fetching payments", async () => {
    session.mockResolvedValue(null);
    const { GET } = await import("@/app/api/admin/dues/export/route");
    const response = await GET();
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(list).not.toHaveBeenCalled();
  });
  it("returns a private CSV attachment for admins", async () => {
    session.mockResolvedValue({ id: "admin" });
    assertAdmin.mockResolvedValue({ userId: "admin" });
    config.mockReturnValue({ year: 2027, campaignId: "campaign", start: 1, end: 2 });
    list.mockResolvedValue([]);
    const { GET } = await import("@/app/api/admin/dues/export/route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain('filename="dues-2027.csv"');
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).toContain("Member name");
  });
  it("returns an error instead of an empty report on upstream failure", async () => {
    session.mockResolvedValue({ id: "admin" });
    assertAdmin.mockResolvedValue({ userId: "admin" });
    config.mockReturnValue({ year: 2027, campaignId: "campaign", start: 1, end: 2 });
    list.mockRejectedValue(new Error("sensitive upstream details"));
    const { GET } = await import("@/app/api/admin/dues/export/route");
    const response = await GET();
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("sensitive");
  });
});
