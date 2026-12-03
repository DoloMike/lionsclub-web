import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Container";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Thank you for supporting the Lewisport Lions Club.",
  robots: { index: false, follow: false },
};

export default function ThankYouPage() {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto max-w-xl text-center">
        <div aria-hidden="true" className="mx-auto mb-8 h-1 w-16 rounded-full bg-accent" />
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Thank you for your support.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          You’re helping the Lewisport Lions Club serve our community.
        </p>
        <p className="mt-4 text-base text-muted-foreground">
          Look for your receipt or confirmation from Zeffy in your email.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground">
            Back to home
          </Link>
          <Link href="/contact" className="inline-flex min-h-12 items-center px-4 font-semibold underline underline-offset-4">
            Contact the club
          </Link>
        </div>
      </div>
    </Container>
  );
}
