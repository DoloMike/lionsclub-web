import type { SessionProfile } from "@/lib/auth/session-profile";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ config: vi.fn(), enabled: vi.fn(), status: vi.fn() }));
vi.mock("@/lib/zeffy-dues", () => ({ getZeffyDuesConfig: mocks.config, zeffyDuesEnabled: mocks.enabled }));
vi.mock("@/lib/data/zeffy-dues", () => ({ getZeffyDuesStatus: mocks.status }));
import { getDuesBanner } from "@/lib/data/dues-banner";

const session = { user: { id: "member-id" }, role: "member" } as SessionProfile;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.config.mockReturnValue({ year: 2027, cents: 5500 });
  mocks.enabled.mockReturnValue(true);
  mocks.status.mockResolvedValue({ paid: false });
});

describe("dues announcement audience", () => {
  it("shows guests the configured year and price without accessing member records", async () => {
    expect(await getDuesBanner(null)).toEqual({ year: 2027, amount: "$55.00" });
    expect(mocks.status).not.toHaveBeenCalled();
  });
  it("checks the signed-in account and current membership year", async () => {
    expect(await getDuesBanner(session)).not.toBeNull();
    expect(mocks.status).toHaveBeenCalledWith("member-id", 2027);
  });
  it("hides the reminder for members whose dues are paid", async () => {
    mocks.status.mockResolvedValue({ paid: true });
    expect(await getDuesBanner(session)).toBeNull();
  });
  it("hides when checkout is disabled or outside the configured payment window", async () => {
    mocks.enabled.mockReturnValue(false);
    expect(await getDuesBanner(session)).toBeNull();
    expect(mocks.status).not.toHaveBeenCalled();
  });
  it("hides when configuration is missing", async () => {
    mocks.config.mockReturnValue(null);
    expect(await getDuesBanner(null)).toBeNull();
  });
  it("does not encourage another payment or break the site when status lookup fails", async () => {
    mocks.status.mockRejectedValue(new Error("database unavailable"));
    expect(await getDuesBanner(session)).toBeNull();
  });
});
