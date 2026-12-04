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
            <div className="border-b border-border bg-primary p-6 text-primary-foreground">
              <p className="font-semibold">Annual membership{config ? ` · ${config.year}` : ""}</p>
            </div>
            <div className="space-y-5 p-6">
              {enabled && config && amount ?
                  <ExternalLink href={config.url} className="inline-flex w-full justify-center rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Pay {amount}</ExternalLink> :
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
