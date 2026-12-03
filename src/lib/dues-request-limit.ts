// Per-process protection; production ingress should also enforce distributed limits.
const limits = new Map<string, { count: number; expires: number }>();
export function allowDuesRequest(key: string, count: number, windowMs: number) {
  const now = Date.now();
  for (const [id, entry] of limits) if (entry.expires <= now) limits.delete(id);
  const current = limits.get(key);
  if (current && current.count >= count) return false;
  if (!current && limits.size >= 10000) return false;
  limits.set(key, { count: (current?.count ?? 0) + 1, expires: current?.expires ?? now + windowMs });
  return true;
}
