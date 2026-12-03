import "server-only";
import { env } from "@/lib/env";
import { allowDuesRequest } from "@/lib/dues-request-limit";

export type ZeffyPayment = {
  id: string; campaign_id: string; created: number; amount: number; currency: string;
  status: string; type: string; refund_status: string; dispute: unknown;
  buyer: { email: string | null };
  items: { id: string; type: string; rate_id: string | null; amount: number; currency: string;
    questions: { type: string; answer: string | string[] | boolean }[] }[];
};

type List<T> = { data: T[]; has_more: boolean; next_cursor: string | null };

export async function zeffyGet<T>(path: string, query?: URLSearchParams): Promise<T> {
  if (!env.zeffy.apiKey || !/^\/(campaigns|payments|contacts)(\/[-a-zA-Z0-9]+)?$/.test(path)) {
    throw new Error("Zeffy is not configured");
  }
  if (!allowDuesRequest("zeffy-api", 80, 60000)) throw new Error("Please retry Zeffy verification shortly");
  const url = new URL(`https://api.zeffy.com/api/v1${path}`);
  if (query) url.search = query.toString();
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${env.zeffy.apiKey}` },
    cache: "no-store", signal: AbortSignal.timeout(10000), redirect: "error",
  });
  if (!response.ok) throw new Error("Unable to verify Zeffy data");
  return await response.json() as T;
}

/** Bounded pagination: never silently treat a partial result as complete. */
export async function zeffyList<T>(path: string, filters: Record<string, string>): Promise<T[]> {
  const query = new URLSearchParams({ ...filters, limit: "100" });
  const data: T[] = [];
  for (let page = 0; page < 10; page++) {
    const result = await zeffyGet<List<T>>(path, query);
    if (!Array.isArray(result.data)) throw new Error("Unexpected Zeffy response");
    data.push(...result.data);
    if (!result.has_more) return data;
    if (!result.next_cursor || query.get("starting_after") === result.next_cursor) break;
    query.set("starting_after", result.next_cursor);
  }
  throw new Error("Zeffy results need manual reconciliation");
}

export async function verifyDuesCampaign(config: { campaignId: string; rateId: string; cents: number }) {
  const campaign = await zeffyGet<{ status: string; is_archived: boolean; currency: string;
    rates: { id: string; amount: number; currency: string; is_pay_what_you_can: boolean }[];
    questions: { type: string; required: boolean; scope: string; rate_ids: string[] }[] }>(`/campaigns/${config.campaignId}`);
  const rate = campaign.rates?.find(rate => rate.id === config.rateId);
  if (campaign.status !== "active" || campaign.is_archived || campaign.currency !== "usd" ||
      !rate || rate.amount !== config.cents || rate.currency !== "usd" || rate.is_pay_what_you_can ||
      !["name", "email", "address"].every(type => campaign.questions?.some(question =>
        question.type === type && question.required && question.scope === "per_ticket" &&
        (!question.rate_ids?.length || question.rate_ids.includes(config.rateId))))) {
    throw new Error("Dues campaign needs review");
  }
}
