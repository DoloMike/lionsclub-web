import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Container } from "@/components/Container";
import { DuesStatus } from "@/components/dues/DuesStatus";
import { DuesSignIn } from "@/components/dues/DuesActions";
import { getSessionUser } from "@/lib/auth/get-session";
import { getZeffyDuesStatus } from "@/lib/data/zeffy-dues";
import { getZeffyDuesConfig, zeffyDuesEnabled } from "@/lib/zeffy-dues";

export const metadata: Metadata = { title: "Dues payment status", robots: { index: false, follow: false } };

export const dynamic = "force-dynamic";

export default async function DuesReceiptPage() {
  const user = await getSessionUser();
  const config = getZeffyDuesConfig();
  let status = { paid: false, verifiedAt: undefined as string | undefined };
  let unavailable = false;
  if (user && config) {
    try { status = await getZeffyDuesStatus(user.id, config.year); } catch { unavailable = true; }
  }
  return <>
    <PageHeader title="Your dues payment" description="Thanks for supporting the Lewisport Lions Club." />
    <Container className="max-w-2xl space-y-5 py-8">
      <p>Your receipt from Zeffy confirms your payment. Returning to this page alone does not confirm that dues have been paid.</p>
      {user && config && zeffyDuesEnabled() && !unavailable ? <DuesStatus {...status} year={config.year} /> :
        !user ? <p><DuesSignIn /> to check membership using your verified email. Guest payments remain valid without a website account.</p> :
          <p>Account payment verification is currently unavailable. Check your receipt or contact the club for help.</p>}
      <Link href="/dues" className="underline">Back to annual dues</Link>
    </Container>
  </>;
}
