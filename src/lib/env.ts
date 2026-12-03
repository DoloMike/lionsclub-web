export const env = {
  isDevelopment: process.env.NODE_ENV === "development",
  isStaging:
    process.env.NEXT_PUBLIC_APP_URL?.includes("staging") ?? false,
  isProduction: process.env.NODE_ENV === "production",

  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
  dues: {
    enabled: process.env.MEMBERSHIP_DUES_ENABLED === "true",
    year: process.env.MEMBERSHIP_DUES_YEAR ?? "",
    cents: process.env.MEMBERSHIP_DUES_AMOUNT_CENTS ?? "",
    periodStart: process.env.MEMBERSHIP_DUES_PERIOD_START ?? "",
    periodEnd: process.env.MEMBERSHIP_DUES_PERIOD_END ?? "",
  },
  zeffy: {
    apiKey: process.env.ZEFFY_API_KEY ?? "",
    campaignId: process.env.ZEFFY_DUES_CAMPAIGN_ID ?? "ba60cf99-28a9-4659-b6d5-21278125b8d3",
    rateId: process.env.ZEFFY_DUES_RATE_ID ?? "79249fda-7c38-46c9-8078-ee112540c3bb",
    campaignUrl: process.env.ZEFFY_DUES_CAMPAIGN_URL ?? "https://www.zeffy.com/ticketing/international-association-of-lions-clubs-lewisport-chapter-annual-dues",
  },
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    /** Server-only: internal URL to bypass Cloudflare for SSR requests */
    internalUrl: process.env.SUPABASE_INTERNAL_URL ?? "",
  },
  /** Optional — chicken checkout is disabled until set */
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? "",
    /**
     * `whsec_…` from Stripe. When set, the webhook is the source of truth for
     * paid orders; the `/fundraising/order/return` page falls back to inserting
     * the row only if the webhook hasn't landed (or isn't configured).
     */
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  },
  /** Same Web client ID as Google OAuth / One Tap (public) */
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
  heritageFestival: {
    notificationWebhookUrl:
      process.env.HERITAGE_FESTIVAL_SIGNUP_NOTIFY_WEBHOOK_URL ?? "",
    notificationWebhookSecret:
      process.env.HERITAGE_FESTIVAL_SIGNUP_NOTIFY_WEBHOOK_SECRET ?? "",
  },
  /** IANA timezone for fundraiser order deadlines vs "today" (Hancock County, KY) */
  siteTimezone:
    process.env.NEXT_PUBLIC_SITE_TIMEZONE ?? "America/Kentucky/Louisville",
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    env.supabase.url &&
      env.supabase.anonKey &&
      env.supabase.serviceRoleKey
  );
}

export function isStripeConfigured(): boolean {
  return Boolean(env.stripe.secretKey);
}

export function isStripeWebhookConfigured(): boolean {
  return Boolean(env.stripe.secretKey && env.stripe.webhookSecret);
}

export function isGoogleOneTapConfigured(): boolean {
  return Boolean(env.googleClientId);
}

export function isHeritageFestivalNotificationConfigured(): boolean {
  return Boolean(env.heritageFestival.notificationWebhookUrl);
}
