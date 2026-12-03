# Annual membership dues with Zeffy

`/dues` is public. It collects member name, email, and complete mailing address
in a custom club form, then offers the club's existing Zeffy campaign in a new
tab or an optional embedded checkout. Apple Pay requires the direct Zeffy tab.
Card and eligible Google Pay work in the embed. PayPal and Stripe Link are not
advertised. Any contribution to Zeffy is optional and separate from club dues.

## Configuration

1. Apply migrations with `supabase migration up --local` and test the private
   tables. Both browser roles are denied access. This was applied locally on
   December 3, 2026. Do not reset an existing database to apply these changes.
2. Set `ZEFFY_API_KEY` in the server environment, never `NEXT_PUBLIC_*`. For a
   terminal opened before the Windows User variable was set:
   `$env:ZEFFY_API_KEY = [Environment]::GetEnvironmentVariable('ZEFFY_API_KEY', 'User')`.
   Restart the server after changing environment configuration. Production needs
   this secret in its own hosting environment; a Windows variable is local only.
3. Set `MEMBERSHIP_DUES_YEAR` to the club-approved membership label and
   `MEMBERSHIP_DUES_AMOUNT_CENTS=5500`. Set `MEMBERSHIP_DUES_PERIOD_START` and
   `MEMBERSHIP_DUES_PERIOD_END` to explicit ISO 8601 timestamps with timezone,
   defining the payment window [start, end). Do not infer a membership year from
   a campaign that is reused annually. Payment windows for different years must
   not overlap. The label is 2027 (confirmed by the user). The initial window
   accepts early payments from December 3, 2026 through December 31, 2027,
   using midnight in America/Chicago for both boundaries. This window was an
   implementation assumption communicated to the user; adjust it if the club
   uses a different renewal cycle. Local `.env.local` enables these settings;
   `.env.example` leaves checkout disabled for new environments.
4. Confirm `NEXT_PUBLIC_APP_URL` matches the actual browser origin. Keep preview
   deployments set to `NEXT_PUBLIC_NOINDEX=true`.
5. Set `MEMBERSHIP_DUES_ENABLED=true` after configuration and verification.
   The configured price/rate is checked against Zeffy before every registration.
   A changed or inactive campaign fails closed instead of charging a stale price.

The campaign and rate default to the club's active annual-dues campaign. API
inspection on December 3, 2026 confirmed a fixed $55 Membership rate, required
per-member Full Name, required per-member Email, and up to 10 memberships per
purchase. No purchase or campaign setting was changed by this implementation.
The API supports campaign reads but not editing campaign questions, address
requirements, enabled wallets, return URLs, or webhook settings. POST /payments
records offline payments; it does not run an online card checkout.

## Matching membership to an account

The account ID always comes from the validated Supabase session. Signed-in
registrations must use that account's verified email. Guests can register and
pay without an account. Registration stores contact details but never marks dues
paid. The API key, addresses, and payment objects are never returned to clients.

After sign-in, on page load, on returning focus from the Zeffy tab, or with
**Check payment status**, the server reads Zeffy contacts and payments. It accepts
only an online, succeeded, USD payment within the configured payment window,
with the expected campaign and a $55 item for the configured membership rate.
The individual item's **member email** must match the account's verified email;
a buyer email alone does not grant membership to the buyer of a family order.
The checkout instructions ask members to enter the same email as both buyer
and member. Group orders and different payer/member emails may need manual
reconciliation because the API payment filter searches the buyer's contact.

The paid membership item is persisted privately against the account. A database
function prevents the same item being linked to two accounts or years. Website
roles and admin privileges are separate and do not change after payment.

Existing linked payments are re-read on refresh. Pending, failed, disputed,
and even partially refunded payments do not count as paid. A failed refresh
reports an error; it does not fabricate a successful verification. Saved status
shows its last verification date. This implementation reconciles when the member
visits/returns to the dues page, rather than through background webhooks.

A new browser account can claim a guest payment only with a matching verified
member email. The user made the per-member Email question required in the Zeffy
dashboard, and the API subsequently confirmed `required: true`. There is no
campaign-edit API for changing that setting. Older payments without a member
email need club help. The club form collects email and mailing address and the
checkout instructions explain that the member email must match the account.

## Verification before rollout

- Set the membership label/payment window and enable locally, with no real charge.
- Check the custom form, keyboard/mobile layout, guest checkout and signed-in
  account flow. The club form precedes Zeffy's form; Zeffy may repeat name/email.
- In a normal browser verify the embedded checkout and direct Apple Pay flow;
  browser automation was blocked by Windows access, and automated requests to
  the public Zeffy form received a Cloudflare challenge in this session.
- Configure Zeffy's custom thank-you URL to `/dues/receipt` in the dashboard if
  desired. The return URL never establishes payment; it offers API verification.
- Verify with a club-approved test payment that includes member email, then
  check refund reconciliation. No live payment was made during implementation.
- Use a shared ingress rate limiter in production. The current form and status
  limits are per process, with bounded provider pagination and request timeouts.
- Confirm retention/reconciliation for incomplete contact registrations with
  the treasurer. They are not payments and must not be treated as paid members.

The existing chicken Stripe checkout and webhook remain intact. The original
Stripe dues ledger/handler remain to accept any earlier Stripe dues sessions;
new dues registrations do not create Stripe Checkout sessions.

## Launch monitoring

Better Stack is the existing uptime provider. Keep the existing
`Lions Club - public health` monitor on `/api/health` unchanged. Add a separate
keyword monitor on `https://lewisportlions.club/api/health/dues`, expecting
`"status":"ok"`, after the endpoint is deployed and verified.

The dues endpoint returns 200 only while dues are enabled and within the payable
window, both private Zeffy tables are readable, and the live campaign/rate and
required member name/email questions match. Failures return a generic 503
without payer details or credentials. Concurrent probes share a request and
results are held for 30 seconds to bound provider calls; HTTP responses are
`no-store`. The monitor does not create registrations, send mail, or make charges.

The dues pages force dynamic rendering so runtime configuration and a member's
session are never baked into a build-time page. Zeffy remains the only sender of
dues receipts and payment confirmations. No separate email provider is required
for this release. Browser-based wallet verification and any real payment test
must be reported separately from API/schema readiness; the health check is not
proof of a completed charge.
