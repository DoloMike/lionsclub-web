import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/get-session";
import { saveDuesRegistration, verifiedDuesEmail } from "@/lib/data/zeffy-dues";
import { env } from "@/lib/env";
import { getZeffyDuesConfig, parseDuesRegistration, zeffyDuesEnabled } from "@/lib/zeffy-dues";
import { verifyDuesCampaign } from "@/lib/zeffy";
import { allowDuesRequest } from "@/lib/dues-request-limit";

export async function POST(request: Request) {
  const config = getZeffyDuesConfig();
  if (!config || !zeffyDuesEnabled()) return NextResponse.json({ error: "Online dues checkout is currently unavailable." }, { status: 503 });
  let origin: string;
  try { origin = new URL(env.appUrl).origin; } catch {
    return NextResponse.json({ error: "Online checkout is unavailable." }, { status: 503 });
  }
  if (request.headers.get("origin") !== origin) return NextResponse.json({ error: "Invalid checkout origin." }, { status: 403 });
  let registration;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return NextResponse.json({ error: "Form is too large." }, { status: 413 });
    registration = parseDuesRegistration(JSON.parse(raw));
  } catch { /* Return the same validation error for malformed JSON. */ }
  if (!registration) return NextResponse.json({ error: "Please enter your name, email, and complete mailing address." }, { status: 400 });
  if (!allowDuesRequest("registrations", 30, 60000)) return NextResponse.json({ error: "Please wait a minute before trying again." }, { status: 429 });
  try {
    const user = await getSessionUser();
    const accountEmail = verifiedDuesEmail(user);
    if (user && (!accountEmail || registration.email !== accountEmail)) {
      return NextResponse.json({ error: "Use your verified account email, or sign out to pay as a guest." }, { status: 400 });
    }
    await verifyDuesCampaign(config);
    await saveDuesRegistration(registration, user?.id ?? null, config.year);
    return NextResponse.json({ url: config.url }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("Zeffy dues checkout could not be started");
    return NextResponse.json({ error: "We could not open checkout. Please try again shortly." }, { status: 502 });
  }
}
