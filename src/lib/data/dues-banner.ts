import "server-only";
import type { SessionProfile } from "@/lib/auth/session-profile";
import { getZeffyDuesStatus } from "@/lib/data/zeffy-dues";
import { formatDues } from "@/lib/dues";
import { getZeffyDuesConfig, zeffyDuesEnabled } from "@/lib/zeffy-dues";

export async function getDuesBanner(session: SessionProfile | null) {
  const config = getZeffyDuesConfig();
  if (!config || !zeffyDuesEnabled()) return null;

  if (session) {
    try {
      const status = await getZeffyDuesStatus(session.user.id, config.year);
      if (status.paid) return null;
    } catch {
      // Avoid encouraging another payment when saved status cannot be checked.
      return null;
    }
  }

  return { year: config.year, amount: formatDues(config.cents) };
}
