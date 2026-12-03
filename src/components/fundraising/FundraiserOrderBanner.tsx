import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import type { FundraiserBannerSegment } from "@/lib/data/fundraiser-banner";
import { googleMapsSearchUrl } from "@/lib/maps-links";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { ExternalLink } from "@/components/ExternalLink";

function PickupBannerLocation({ label }: { label: string }) {
  const href = googleMapsSearchUrl(label);
  if (!href) return null;
  return (
    <p className="mt-0.5 text-sm text-warning-foreground/85">
      <strong>Pickup location:</strong>{" "}
      <ExternalLink
        href={href}
        className="font-medium text-warning-foreground underline-offset-2 hover:underline"
      >
        {label}
      </ExternalLink>
    </p>
  );
}

/** Site-wide fundraiser banners (ordering CTA vs post-deadline notice). Not dismissible. */
export function FundraiserOrderBanner({
  segments,
}: {
  segments: FundraiserBannerSegment[];
}) {
  if (segments.length === 0) {
    return null;
  }

  return (
    <>
      {segments.map((s) => (
        <AnnouncementBanner
          key={s.bannerKey}
          label="Chicken cook fundraiser"
          headline={s.headline}
          summary={s.summary}
          details={s.pickupLocation ? <PickupBannerLocation label={s.pickupLocation} /> : undefined}
          actions={<>
              {s.showOrderButton ? (
                <ButtonLink href="/fundraising/order" size="md">
                  Order chickens
                </ButtonLink>
              ) : null}
              <Link
                href="/fundraising"
                className="text-sm font-medium text-warning-foreground/85 underline-offset-4 transition-colors hover:text-warning-foreground hover:underline"
              >
                Details
              </Link>
          </>}
        />
      ))}
    </>
  );
}
