"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function AnnouncementBanner({
  label,
  headline,
  summary,
  details,
  actions,
  hideOnPaths = [],
}: {
  label: string;
  headline: string;
  summary?: string;
  details?: ReactNode;
  actions?: ReactNode;
  hideOnPaths?: string[];
}) {
  const pathname = usePathname();
  if (hideOnPaths.some(path => pathname === path || pathname?.startsWith(`${path}/`))) return null;

  return (
    <div className="campaign-banner border-b border-warning-border bg-gradient-to-r from-warning-bg via-warning-bg/85 to-warning-bg ring-1 ring-inset ring-accent/20" role="region" aria-label={label}>
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:px-8">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-warning-foreground">{headline}</p>
          {summary && <p className="mt-0.5 text-sm text-warning-foreground/85">{summary}</p>}
          {details}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">{actions}</div>}
      </div>
    </div>
  );
}
