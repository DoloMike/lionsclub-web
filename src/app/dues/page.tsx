import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";
import { PageHeader } from "@/components/PageHeader";
import { DuesSignIn } from "@/components/dues/DuesActions";
import { ExternalLink } from "@/components/ExternalLink";
import { DuesStatus } from "@/components/dues/DuesStatus";
import { getSessionUser } from "@/lib/auth/get-session";
import { getZeffyDuesStatus, verifiedDuesEmail } from "@/lib/data/zeffy-dues";
import { formatDues } from "@/lib/dues";
import { getZeffyDuesConfig, zeffyDuesEnabled } from "@/lib/zeffy-dues";
import { checkDuesReadiness } from "@/lib/dues-health";

export const metadata: Metadata = {
  title: "Pay Annual Dues",
  description: "Pay Lewisport Lions Club membership dues securely through Zeffy. No account required.",
  alternates: { canonical: "/dues" },
};

export const dynamic = "force-dynamic";

export default async function DuesPage() {
  const config = getZeffyDuesConfig();
  const enabled = zeffyDuesEnabled() && await checkDuesReadiness();
  const user = await getSessionUser();
  const email = verifiedDuesEmail(user);
  let status = { paid: false, verifiedAt: undefined as string | undefined };
  let statusUnavailable = false;
  if (user && config) {
    try { status = await getZeffyDuesStatus(user.id, config.year); }
    catch { statusUnavailable = true; }
  }
  const amount = config ? formatDues(config.cents) : undefined;
  return <>
    <div className="print:hidden"><PageHeader title="A little dues. A lot of good." description="Renew your Lewisport Lions Club membership and keep service moving in our community." /></div>
    <Container className="py-8 print:p-0">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] print:block">
        <div className="space-y-6 print:hidden">
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-primary p-6 text-primary-foreground">
              <p className="font-semibold">Annual membership{config ? ` · ${config.year}` : ""}</p>
              <h2 className="mt-2 text-3xl font-bold">{amount ?? "Pay your dues"}</h2>
            </div>
            <div className="space-y-5 p-6">
              {status.paid ? <p className="rounded-lg border border-border p-4 font-semibold" role="status">Thank you! Your account already shows dues paid for {config?.year}. Check with the club before making another payment.</p> : <>
                {!user && <p className="text-sm text-muted-foreground"><DuesSignIn /> to track your membership, or pay as a guest.</p>}
                {statusUnavailable ? <p role="status">Please wait until we can check your existing dues status before starting another payment.</p> : user && !email ? <p role="status">Verify your account email before continuing, or sign out to pay as a guest.</p> : enabled && config && amount ?
                  <ExternalLink href={config.url} className="inline-flex w-full justify-center rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Pay {amount}</ExternalLink> :
                  <p role="status">Online dues payments are being set up. Please contact the club.</p>}
              </>}
            </div>
          </section>
          {user && email && config && enabled && !statusUnavailable && <DuesStatus {...status} year={config.year} />}
          {statusUnavailable && <p role="status">Your saved membership status is temporarily unavailable. Check your Zeffy receipt before making another payment.</p>}
        </div>
        <div className="space-y-6">
          <aside className="rounded-2xl border border-border bg-card p-6 print:hidden">
            <h2 className="text-xl font-bold">Simple, secure, and for the club.</h2>
            <ul className="mt-4 space-y-3 text-base text-muted-foreground">
              <li>Zeffy processes your payment; the club receives your full dues.</li>
              <li>Use card, Apple Pay, or Google Pay when offered by Zeffy on your device.</li>
              <li>Any extra contribution to Zeffy is optional.</li>
              <li>Watch for your receipt from Zeffy after checkout.</li>
            </ul>
            <p className="mt-5 text-sm">For family rates or help with a payment, <Link href="/contact" className="underline">contact the club</Link>.</p>
          </aside>
        </div>
      </div>
    </Container>
  </>;
}
