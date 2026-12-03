"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ExternalLink } from "@/components/ExternalLink";
import { fieldClassName } from "@/components/ui/field";

export function ZeffyDuesForm({ email, name, amount }: { email?: string; name?: string; amount: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [checkout, setCheckout] = useState<{ url: string; email: string } | null>(null);
  const [embedded, setEmbedded] = useState(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (checkout) heading.current?.focus(); }, [checkout]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true; setPending(true); setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const body = JSON.stringify(values);
    if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch("/api/checkout/dues", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, attemptId: attempt.current.id }) });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") throw new Error(data.error || "Unable to open checkout.");
      const target = new URL(data.url);
      if (target.protocol !== "https:" || target.hostname !== "www.zeffy.com") throw new Error("Unable to open checkout.");
      setCheckout({ url: target.href, email: String(values.email) });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to open checkout."); }
    finally { busy.current = false; setPending(false); }
  }
  if (checkout) {
    const embedUrl = new URL(checkout.url);
    embedUrl.pathname = `/embed${embedUrl.pathname}`;
    return <div className="space-y-5">
      <h3 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none">Your details are saved. Let’s pay your dues.</h3>
      <p>Use <strong className="break-all">{checkout.email}</strong> for both the buyer and member email in Zeffy. Choose one membership for yourself.</p>
      <ExternalLink href={checkout.url} className="inline-flex w-full justify-center rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Pay {amount} securely with Zeffy</ExternalLink>
      <p className="text-sm text-muted-foreground">Opens a new tab. Card, Apple Pay, and Google Pay are shown when available on your device.</p>
      <p className="text-sm text-muted-foreground">Zeffy may ask for your name and email again. Any contribution to Zeffy is optional and separate from your dues.</p>
      <details onToggle={event => { if (event.currentTarget.open) setEmbedded(true); }}>
        <summary className="cursor-pointer font-semibold underline underline-offset-4">Prefer to pay on this page?</summary>
        <p className="my-3 text-sm text-muted-foreground">Use card or eligible Google Pay here. For Apple Pay, use the button above.</p>
        {embedded && <iframe title="Lewisport Lions Club secure Zeffy dues checkout" src={embedUrl.href} allow="payment" loading="lazy" className="h-[850px] w-full rounded-lg border border-border bg-white" />}
      </details>
      <p className="border-t border-border pt-5">Finished paying? {email ? "Return here to see your updated membership status below." : "Watch for your receipt from Zeffy."} Your Zeffy receipt is your payment confirmation.</p>
    </div>;
  }
  const fields = [
    { name: "name", label: "Full name", autoComplete: "name", maxLength: 160, value: name },
    { name: "email", label: "Email", autoComplete: "email", maxLength: 254, value: email, type: "email" },
    { name: "line1", label: "Mailing address", autoComplete: "address-line1", maxLength: 160 },
    { name: "line2", label: "Apartment, suite, etc. (optional)", autoComplete: "address-line2", maxLength: 160 },
    { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
    { name: "state", label: "State / province", autoComplete: "address-level1", maxLength: 100 },
    { name: "postal_code", label: "ZIP / postal code", autoComplete: "postal-code", maxLength: 20 },
    { name: "country", label: "Country code", autoComplete: "country", maxLength: 2, value: "US" },
  ];
  return <form onSubmit={submit} className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">{fields.map(field => <label key={field.name} className={`block text-base font-medium ${["name", "email", "line1", "line2"].includes(field.name) ? "sm:col-span-2" : ""}`}>
      {field.label}<input name={field.name} type={field.type ?? "text"} autoComplete={field.autoComplete} defaultValue={field.value} maxLength={field.maxLength}
        required={field.name !== "line2"} minLength={field.name === "name" ? 2 : undefined} readOnly={field.name === "email" && Boolean(email)}
        pattern={field.name === "country" ? "[A-Za-z]{2}" : undefined} className={fieldClassName("mt-1 min-h-12 text-base")} />
    </label>)}</div>
    {email && <p className="text-sm text-muted-foreground">We use your verified account email to match your payment. Paying for someone else? Sign out and continue as a guest.</p>}
    <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <p className="text-sm text-muted-foreground">We keep these details for club membership records. Payment is completed securely through Zeffy. <Link href="/privacy" className="underline">Privacy policy</Link></p>
    <button type="submit" disabled={pending} className="w-full rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">{pending ? "Saving your details…" : "Continue to payment"}</button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </form>;
}
