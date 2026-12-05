import "server-only";
import { assertAdmin } from "@/lib/auth/assert-admin";
import { buildDuesPaymentRows } from "@/lib/dues-report";
import { getZeffyDuesConfig } from "@/lib/zeffy-dues";
import { zeffyList, type ZeffyPayment } from "@/lib/zeffy";

export async function getAdminDuesPayments() {
  await assertAdmin();
  const config = getZeffyDuesConfig();
  if (!config) throw new Error("Dues are not configured");
  const payments = await zeffyList<ZeffyPayment>("/payments", {
    campaign: config.campaignId,
    "created[gte]": String(config.start), "created[lt]": String(config.end),
  });
  return { year: config.year, rows: buildDuesPaymentRows(payments, config) };
}
