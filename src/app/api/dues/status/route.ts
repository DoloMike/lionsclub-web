import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/get-session";
import { syncZeffyDues, verifiedDuesEmail } from "@/lib/data/zeffy-dues";
import { env } from "@/lib/env";
import { zeffyDuesEnabled } from "@/lib/zeffy-dues";
import { allowDuesRequest } from "@/lib/dues-request-limit";

export async function POST(request: Request) {
  if (!zeffyDuesEnabled()) return NextResponse.json({ error: "Dues verification is unavailable." }, { status: 503 });
  let origin: string;
  try { origin = new URL(env.appUrl).origin; } catch {
    return NextResponse.json({ error: "Dues verification is unavailable." }, { status: 503 });
  }
  if (request.headers.get("origin") !== origin) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  try {
    const user = await getSessionUser();
    if (!user || !verifiedDuesEmail(user)) return NextResponse.json({ error: "Sign in with a verified email to check your membership." }, { status: 401 });
    if (!allowDuesRequest(`status:${user.id}`, 1, 15000)) return NextResponse.json({ error: "Please wait 15 seconds before checking again." }, { status: 429 });
    const status = await syncZeffyDues(user);
    return NextResponse.json(status, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    console.error("Zeffy dues verification failed");
    return NextResponse.json({ error: "We could not verify your payment. Check your Zeffy receipt before paying again." }, { status: 502 });
  }
}
