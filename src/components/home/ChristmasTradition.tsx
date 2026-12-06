import Image from "next/image";
import { Container } from "@/components/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";

export function ChristmasTradition() {
  return (
    <section className="py-12 sm:py-16" aria-labelledby="christmas-tradition">
      <Container>
        <div className="relative isolate grid items-center gap-6 rounded-3xl border border-border/60 bg-section-warm px-6 py-8 sm:px-10 lg:grid-cols-5 lg:gap-0 lg:py-10">
          <div className="relative z-10 lg:col-span-2">
            <Eyebrow tone="primary">Community traditions</Eyebrow>
            <h2 id="christmas-tradition" className="mt-3 max-w-sm text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              A little Christmas magic.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted-foreground">
              From parade-morning pancakes to Santa&apos;s sleigh, we&apos;re proud
              to help keep Lewisport and Hawesville&apos;s holiday traditions rolling.
            </p>
          </div>
          <div className="relative lg:col-span-3 lg:-mr-12">
            <div aria-hidden className="pointer-events-none absolute inset-x-12 inset-y-8 -z-10 rounded-full bg-accent/10 blur-3xl" />
            <Image
              src="/images/lions-christmas-sleigh.webp"
              alt="Santa and elves riding the Lewisport Lions Club Christmas parade sleigh."
              width={1280}
              height={819}
              sizes="(min-width: 1024px) 600px, (min-width: 640px) 80vw, 90vw"
              className="h-auto w-full -rotate-2 drop-shadow-[0_14px_12px_rgba(0,0,0,0.14)] dark:drop-shadow-[0_14px_14px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
