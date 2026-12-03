import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ user: vi.fn(), sync: vi.fn(), allowed: vi.fn(), enabled: vi.fn(), env: { appUrl: "https://club.example" } }));
vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@/lib/auth/get-session", () => ({ getSessionUser: mocks.user }));
vi.mock("@/lib/data/zeffy-dues", () => ({ syncZeffyDues: mocks.sync,
  verifiedDuesEmail: (user: { email: string; email_confirmed_at?: string } | null) => user?.email_confirmed_at ? user.email : null }));
vi.mock("@/lib/zeffy-dues", () => ({ zeffyDuesEnabled: mocks.enabled }));
vi.mock("@/lib/dues-request-limit", () => ({ allowDuesRequest: mocks.allowed }));
import { POST } from "@/app/api/dues/status/route";
const user = { id: "server-user", email: "member@example.com", email_confirmed_at: "2026-12-01" };
const request = (origin = "https://club.example") => new Request("https://club.example/api/dues/status", {
  method: "POST", headers: { origin }, body: JSON.stringify({ userId: "spoofed", email: "other@example.com", paid: true }),
});
beforeEach(() => { vi.resetAllMocks(); mocks.user.mockResolvedValue(user); mocks.enabled.mockReturnValue(true); mocks.allowed.mockReturnValue(true); mocks.sync.mockResolvedValue({ paid: true, verifiedAt: "2026-12-03T00:00:00Z" }); });
describe("dues status verification", () => {
  it("uses the verified session identity and returns only the private status marker", async () => {
    const response = await POST(request());
    expect(response.status).toBe(200); expect(mocks.sync).toHaveBeenCalledWith(user);
    expect(await response.json()).toEqual({ paid: true, verifiedAt: "2026-12-03T00:00:00Z" });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("rejects guests and unverified accounts", async () => {
    mocks.user.mockResolvedValueOnce(null);
    expect((await POST(request())).status).toBe(401);
    mocks.user.mockResolvedValueOnce({ ...user, email_confirmed_at: undefined });
    expect((await POST(request())).status).toBe(401); expect(mocks.sync).not.toHaveBeenCalled();
  });
  it("rejects cross-origin calls and rate-limits provider checks", async () => {
    expect((await POST(request("https://other.example"))).status).toBe(403);
    mocks.allowed.mockReturnValueOnce(false);
    expect((await POST(request())).status).toBe(429); expect(mocks.sync).not.toHaveBeenCalled();
  });
  it("does not claim payment confirmation on a provider failure", async () => {
    mocks.sync.mockRejectedValue(new Error("provider failure containing private data"));
    const response = await POST(request());
    expect(response.status).toBe(502); expect(JSON.stringify(await response.json())).not.toContain("private data");
  });
});
