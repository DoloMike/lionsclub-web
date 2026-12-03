import { NextResponse } from "next/server";
import { checkDuesReadiness } from "@/lib/dues-health";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const ready = await checkDuesReadiness();
  return NextResponse.json({ status: ready ? "ok" : "unavailable" }, {
    status: ready ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
