import { env, isSupabaseConfigured } from "@/lib/env";

export type DuesRegistration = {
  attemptId: string;
  name: string;
  email: string;
  address: { line1: string; line2: string; city: string; state: string; postal_code: string; country: string };
};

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

export function parseDuesRegistration(body: unknown): DuesRegistration | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  const text = (key: string, max: number) => typeof value[key] === "string" ? value[key].trim().slice(0, max + 1) : "";
  const attemptId = text("attemptId", 36);
  const name = text("name", 160);
  const email = text("email", 254).toLowerCase();
  const line1 = text("line1", 160);
  const line2 = text("line2", 160);
  const city = text("city", 100);
  const state = text("state", 100);
  const postal_code = text("postal_code", 20);
  const country = text("country", 2).toUpperCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId) ||
      name.length < 2 || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !line1 || line1.length > 160 || line2.length > 160 || !city || city.length > 100 ||
      !state || state.length > 100 || !postal_code || postal_code.length > 20 || !/^[A-Z]{2}$/.test(country) ||
      value.website) return null;
  return { attemptId, name, email, address: { line1, line2, city, state, postal_code, country } };
}
