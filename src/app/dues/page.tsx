import type { Metadata } from "next";
import { Container } from "@/components/Container";
import { PageHeader } from "@/components/PageHeader";
import { ExternalLink } from "@/components/ExternalLink";
import { DuesStatus } from "@/components/dues/DuesStatus";
import { getSessionUser } from "@/lib/auth/get-session";
import { verifiedDuesEmail } from "@/lib/data/zeffy-dues";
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
  const amount = config ? formatDues(config.cents) : undefined;
  return <>
    <PageHeader title="A little dues. A lot of good." />
    <Container className="py-8 print:p-0">
      <div className="max-w-2xl space-y-6">
        <div className="space-y-6 print:hidden">
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-muted/40 px-6 py-5 text-card-foreground">
              <p className="font-semibold">Annual membership{config ? ` · ${config.year}` : ""}</p>
            </div>
            <div className="space-y-5 p-6">
              {enabled && config && amount ?
                  <ExternalLink href={config.url} className="inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border border-[#d6a600] bg-linear-to-b from-[#f6d461] to-[#ebb700] px-6 py-3.5 font-semibold text-[#00338d] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_12px_-5px_rgba(150,105,0,0.35)] transition-[transform,box-shadow,filter] duration-200 motion-safe:hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_8px_18px_-6px_rgba(150,105,0,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card active:translate-y-0 active:shadow-sm motion-reduce:transition-none">
                    Pay {amount}
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 opacity-70">
                      <rect x="5" y="10" width="14" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  </ExternalLink> :
                  <p role="status">Online dues payments are being set up. Please contact the club.</p>}
            </div>
          </section>
          {user && email && config && enabled && <DuesStatus paid={false} year={config.year} silent />}
        </div>
        <div className="space-y-6">
          <aside className="rounded-2xl border border-border bg-card p-6 print:hidden">
            <h2 className="text-xl font-bold">Simple, secure, and for the club.</h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Zeffy processes our payments and covers processing fees, so every cent of your dues goes to the Lewisport Lions Club.
            </p>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Zeffy asks for an optional donation to support their platform. To pay only your dues, select <strong className="text-foreground">“Other”</strong> and enter <strong className="text-foreground">$0</strong> at checkout.
            </p>
          </aside>
        </div>
      </div>
    </Container>
  </>;
}
