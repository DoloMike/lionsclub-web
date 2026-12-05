import { describe, expect, it } from "vitest";
import { buildDuesPaymentRows, buildDuesPaymentsCsv, formatDuesPaidDate } from "@/lib/dues-report";
import type { ZeffyPayment } from "@/lib/zeffy";

const config = { year: 2027, cents: 5500, campaignId: "dues", rateId: "member", start: 1796277600, end: 1830319200, url: "https://www.zeffy.com/ticketing/dues" };
const payment = (overrides: Partial<ZeffyPayment> = {}): ZeffyPayment => ({
  id: "payment", campaign_id: "dues", created: config.start + 1, amount: 11000, currency: "usd",
  status: "succeeded", type: "online", refund_status: "none", dispute: null,
  buyer: { email: "buyer@example.com" },
  items: ["1", "2"].map(id => ({ id, type: "ticket", rate_id: "member", amount: 5500, currency: "usd",
    questions: [{ type: "name", answer: `Member ${id}` }, { type: "email", answer: `member${id}@example.com` }] })),
  ...overrides,
});

describe("dues report", () => {
  it("lists members including guests and group purchases, not just buyers or website accounts", () => {
    const rows = buildDuesPaymentRows([payment(), payment()], config);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ id: "1", name: "Member 1", email: "member1@example.com", paidAt: config.start + 1 });
  });
  it.each<Partial<ZeffyPayment>>([
    { status: "pending" }, { status: "failed" }, { refund_status: "full" }, { refund_status: "partial" },
    { dispute: {} }, { campaign_id: "other" }, { currency: "cad" }, { created: config.start - 1 },
    { created: config.end }, { created: NaN }, { amount: 1 },
  ])("excludes payments outside the paid dues criteria: %j", overrides => {
    expect(buildDuesPaymentRows([payment(overrides)], config)).toEqual([]);
  });
  it("excludes other rates and wrong item amounts, and sorts newest first", () => {
    const old = payment();
    old.items[0].rate_id = "donation";
    old.items[1].amount = 1;
    const newer = payment({ created: config.start + 100 });
    expect(buildDuesPaymentRows([old, newer], config).map(row => row.id)).toEqual(["1", "2"]);
  });
  it("does not substitute a buyer's details when member details are absent", () => {
    const order = payment(); order.items = [order.items[0]]; order.items[0].questions = [];
    expect(buildDuesPaymentRows([order], config)[0]).toMatchObject({ name: "", email: "" });
  });
  it("formats the payment date in Central Time, including near midnight UTC", () => {
    expect(formatDuesPaidDate(Date.parse("2026-12-04T01:00:00Z") / 1000)).toBe("Dec 3, 2026");
  });
  it("exports Excel-compatible CSV with escaped cells and inert formulas", () => {
    const csv = buildDuesPaymentsCsv([{ id: "1", name: '=HYPERLINK("bad")', email: "a,b@example.com", paidAt: config.start }]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"\'=HYPERLINK(""bad"")","a,b@example.com"');
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});
