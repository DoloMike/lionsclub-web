"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function DuesStatus({ paid, year, verifiedAt, silent = false }: { paid: boolean; year: number; verifiedAt?: string; silent?: boolean }) {
  const router = useRouter();
  const busy = useRef(false);
  const lastCheck = useRef(0);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const check = useCallback(async () => {
    if (busy.current) return;
    lastCheck.current = Date.now();
    busy.current = true; setPending(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/dues/status", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to verify payment.");
      setMessage(data.paid ? `Your ${year} dues are confirmed.` : "No completed membership matched yet. Enter your account email in Zeffy’s member email field. Bank payments can take longer. Check your receipt before paying again.");
      router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to verify payment."); }
    finally { busy.current = false; setPending(false); }
  }, [router, year]);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck.current >= 15000) void check();
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [check]);
  if (silent) return null;
  return <section className="rounded-2xl border border-border bg-card p-6" aria-labelledby="dues-status-title">
    <h2 id="dues-status-title" className="text-xl font-bold">Your membership</h2>
    <p className="mt-2">{paid ? `Your account shows dues paid for ${year}.` : `Your account does not yet show dues paid for ${year}.`}</p>
    {verifiedAt && <p className="mt-2 text-sm text-muted-foreground">Last verified: {new Date(verifiedAt).toISOString().slice(0, 10)}. Use the button below to check for updates.</p>}
    <button type="button" onClick={check} disabled={pending} className="mt-4 rounded-lg border border-border px-4 py-3 font-semibold disabled:opacity-50">{pending ? "Checking with Zeffy…" : "Check payment status"}</button>
    <p role="status" className="mt-3 text-sm">{message}</p>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </section>;
}
