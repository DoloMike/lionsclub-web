import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getZeffyDuesConfig, zeffyDuesEnabled } from "@/lib/zeffy-dues";
import { verifyDuesCampaign } from "@/lib/zeffy";

let cached: { ready: boolean; until: number } | undefined;
let inFlight: Promise<boolean> | undefined;

async function inspectDues() {
  const config = getZeffyDuesConfig();
  if (!config || !zeffyDuesEnabled()) return false;
  try {
    const db = getSupabaseAdmin();
    const [registrations, memberships] = await Promise.all([
      db.from("zeffy_dues_registrations").select("id").limit(0).abortSignal(AbortSignal.timeout(8000)),
      db.from("zeffy_dues_memberships").select("id").limit(0).abortSignal(AbortSignal.timeout(8000)),
      verifyDuesCampaign(config),
    ]);
    return !registrations.error && !memberships.error;
  } catch {
    console.error("Membership dues readiness check failed");
    return false;
  }
}

/** Coalesce requests and bound provider calls without caching HTTP responses. */
export async function checkDuesReadiness() {
  if (cached && Date.now() < cached.until) return cached.ready;
  inFlight ??= inspectDues().then(ready => {
    cached = { ready, until: Date.now() + 30000 };
    return ready;
  }).finally(() => { inFlight = undefined; });
  return inFlight;
}
