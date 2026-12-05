import { getSessionAdmin } from "@/lib/auth/get-session";
import { getAdminDuesPayments } from "@/lib/data/admin-dues";
import { buildDuesPaymentsCsv } from "@/lib/dues-report";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!await getSessionAdmin()) return Response.json({ error: "Forbidden" }, { status: 403, headers });
  try {
    const { year, rows } = await getAdminDuesPayments();
    return new Response(buildDuesPaymentsCsv(rows), { headers: {
      ...headers,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="dues-${year}.csv"`,
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return Response.json({ error: "Unable to load dues payments. Please try again." }, { status: 502, headers });
  }
}
