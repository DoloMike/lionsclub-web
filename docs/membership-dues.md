# Annual membership dues with Zeffy

`/dues` is public and shows the 2027 annual dues of $55 with one payment button.
It opens the club's branded Zeffy checkout in a new tab. Zeffy collects required
member name and email once. The user intentionally removed the full mailing
address requirement from Zeffy. There is no duplicate club contact
form, embedded checkout, or paper form. Sign-in is optional.

The dues page keeps its membership-year box and Pay button without a duplicate
price heading, sign-in prompt or visible membership-status box. Signed-in
membership reconciliation still runs silently on load/returning focus. The
always-visible Zeffy explanation states that all dues go to the club and tells
members to select Other and enter $0 to decline Zeffy's optional contribution.

The shared `AnnouncementBanner` also powers the fundraiser strip. The dues
announcement uses the configured year, price, enabled flag and payment window,
and links to `/dues`. It is hidden on dues, thank-you, auth and admin routes and
for signed-in accounts with saved paid dues for the current year. If account
status cannot be read, it stays hidden. Anonymous visitors require no membership
query. The banner reads saved status, not the Zeffy API; visiting the dues page
still reconciles payments. Root layout rendering waits for a request so runtime
campaign settings are not frozen during a production build.

The campaign uses Lions blue (#00338d), the existing Lions logo, and a blue-and-gold
2027 dues banner. These were saved and verified in the signed-in Chrome session
on December 3, 2026. Zeffy adjusts generated color shades for contrast.

## Configuration

- `ZEFFY_API_KEY` is server-only. Production has its own runtime secret; the
  persisted Windows User variable is local only. Never use a public env key.
- `MEMBERSHIP_DUES_ENABLED=true`
- `MEMBERSHIP_DUES_YEAR=2027`
- `MEMBERSHIP_DUES_AMOUNT_CENTS=5500`
- `MEMBERSHIP_DUES_PERIOD_START=2026-12-03T00:00:00-06:00`
- `MEMBERSHIP_DUES_PERIOD_END=2028-01-01T00:00:00-06:00`
- `NEXT_PUBLIC_APP_URL` must match the browser origin. Previews must set
  `NEXT_PUBLIC_NOINDEX=true`.

The user confirmed 2027. The payment window accepts early renewals from December 3,
2026 through December 31, 2027. This was an implementation assumption communicated
to the user; adjust if the club uses a different cycle. Different years' payment
windows must not overlap.

Readiness checks the existing annual-dues campaign's active status, USD fixed $55
rate, and required member name/email questions before showing payment.
Both dues migrations were applied and verified locally before commit. Production
migrations run before deployment. The former private registration table remains
in migration history, but its form/API/writer were removed; no new registrations
are created.

## Checkout and receipts

Apple Pay and Google Pay appear on the direct Zeffy checkout when supported by the
device/browser. Zeffy does not offer Apple Pay in embeds. PayPal and Stripe Link
are not advertised. A contribution to Zeffy is optional and separate from dues.

Zeffy alone sends receipts and thank-you emails. No Resend or separate app receipt
is needed. The dashboard can optionally redirect successful payments to
`https://lewisportlions.club/dues/receipt`. The return URL never proves payment;
it offers account status verification.

The API supports campaign reads, not campaign question/style/return-URL editing
or online charges. POST /payments records offline payments and is not used.
Branding was changed through the dashboard.

## Membership account matching

Account identity comes from the validated Supabase session. A matching verified
account email can claim an eligible guest payment later. Visiting/returning focus
to the dues page, or Check payment status, triggers API reconciliation and stores
verified membership against the account.

An eligible item requires an online, succeeded, unrefunded/undisputed USD payment
within the configured window, expected campaign, and exact $55 membership rate.
The individual member email must match the account's verified email. Buyer email
alone never grants membership to the buyer of a family/group order. Different
payer/member emails may need manual reconciliation because the API payment filter
searches the buyer's contact.

The private membership table has RLS enabled and no direct browser-role access.
A service-role function prevents an item being reassigned to another account/year.
Website/admin roles do not change after payment. Existing linked payments are
re-read so refunds/disputes revoke paid status. API failure reports an error and
retains the last saved verification date. There is no background webhook sync.

## Monitoring and validation

Better Stack is the existing uptime provider. Preserve `/api/health` monitoring
and add a separate keyword monitor for
`https://lewisportlions.club/api/health/dues`, expecting `"status":"ok"` after launch.

The endpoint checks runtime settings/payment window, membership table access, and
live Zeffy campaign/questions. It returns generic 200/503 markers with no payer
details or credentials and HTTP no-store. Concurrent probes share a request and
results are held internally for 30 seconds. Checks never write or charge.

Dues pages render dynamically. Provider requests have bounded pagination,
timeouts, and per-process limits. Multiple instances should share an ingress
limiter. Local guest/signed-in account isolation, required member email validation,
and browser layout were checked without charging a card. The branded public
checkout was visually verified. An actual wallet/card payment and refund still
require a club-approved test; readiness does not prove a completed charge.

Chicken Stripe checkout/webhooks remain intact. Legacy Stripe dues handlers can
still accept earlier Stripe dues sessions; new dues use Zeffy.

## Admin payment list

`/admin/dues` lists the configured year's paid membership items directly from
Zeffy, including guest and group purchases, with member name, member email, and
paid date in America/Chicago. It has no UI pagination; the server reads all API
pages with the existing bounded paginator and fails rather than showing a partial
list. Refunded, disputed, unsuccessful, other-rate, and out-of-window payments
are excluded. The report does not require a linked website account or write to
membership records. Missing member details are shown explicitly rather than
substituting the buyer's identity.

`/api/admin/dues/export` exports the same criteria as UTF-8 CSV for Excel. Both
the data reader and export route independently check site-admin access. The
download uses private/no-store headers and escapes spreadsheet formulas. The
admin dashboard and navigation link to the report. No schema changes needed.
