import { env, isSupabaseConfigured } from "@/lib/env";

export function getZeffyDuesConfig() {
  const year = Number(env.dues.year);
  const cents = Number(env.dues.cents);
  const start = Date.parse(env.dues.periodStart);
  const end = Date.parse(env.dues.periodEnd);
  try {
    const url = new URL(env.zeffy.campaignUrl);
    if (url.protocol !== "https:" || url.hostname !== "www.zeffy.com" ||
        !url.pathname.startsWith("/ticketing/") || url.username || url.password || url.port ||
        !Number.isInteger(year) || year < 2026 || year > 2099 ||
        !Number.isSafeInteger(cents) || cents < 50 || cents > 99999999 ||
        !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(env.dues.periodStart) ||
        !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(env.dues.periodEnd) ||
        !Number.isFinite(start) || !Number.isFinite(end) || start >= end ||
        !env.zeffy.campaignId || !env.zeffy.rateId) return null;
    return { year, cents, start: start / 1000, end: end / 1000,
      campaignId: env.zeffy.campaignId, rateId: env.zeffy.rateId, url: url.href };
  } catch { return null; }
}

export function zeffyDuesEnabled() {
  const config = getZeffyDuesConfig();
  const now = Date.now() / 1000;
  return Boolean(env.dues.enabled && env.zeffy.apiKey && isSupabaseConfigured() && config &&
    now >= config.start && now < config.end);
}
