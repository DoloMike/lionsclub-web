import type { ZeffyPayment } from "@/lib/zeffy";
import type { getZeffyDuesConfig } from "@/lib/zeffy-dues";

export type DuesPaymentRow = { id: string; name: string; email: string; paidAt: number };

/** One row per paid membership, including guests and members bought by someone else. */
export function buildDuesPaymentRows(payments: ZeffyPayment[], config: NonNullable<ReturnType<typeof getZeffyDuesConfig>>): DuesPaymentRow[] {
  const rows = new Map<string, DuesPaymentRow>();
  for (const payment of payments) {
    if (payment.campaign_id !== config.campaignId || payment.status !== "succeeded" ||
        payment.currency !== "usd" || payment.refund_status !== "none" || payment.dispute ||
        !Number.isFinite(payment.created) || payment.created < config.start || payment.created >= config.end ||
        !Number.isSafeInteger(payment.amount) || payment.amount < config.cents) continue;
    for (const item of payment.items ?? []) {
      if (item.type !== "ticket" || item.rate_id !== config.rateId || item.currency !== "usd" || item.amount !== config.cents) continue;
      const answer = (type: string) => {
        const value = item.questions?.find(question => question.type === type)?.answer;
        return typeof value === "string" ? value.trim() : "";
      };
      rows.set(item.id, { id: item.id, name: answer("name"), email: answer("email"), paidAt: payment.created });
    }
  }
  return [...rows.values()].sort((a, b) => b.paidAt - a.paidAt || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

export function formatDuesPaidDate(timestamp: number): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "short", day: "numeric" })
    .format(new Date(timestamp * 1000));
}

function csvCell(value: string): string {
  // Prevent spreadsheet formulas in payer-supplied names and emails.
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildDuesPaymentsCsv(rows: DuesPaymentRow[]): string {
  return "\uFEFF" + [
    ["Member name", "Member email", "Paid date (Central Time)"],
    ...rows.map(row => [row.name, row.email, formatDuesPaidDate(row.paidAt)]),
  ].map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
