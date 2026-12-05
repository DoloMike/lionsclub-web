import Link from "next/link";
import { getAdminDuesPayments } from "@/lib/data/admin-dues";
import { formatDuesPaidDate } from "@/lib/dues-report";

export default async function AdminDuesPage() {
  let report: Awaited<ReturnType<typeof getAdminDuesPayments>>;
  try {
    report = await getAdminDuesPayments();
  } catch {
    return <div>
      <h1 className="text-2xl font-bold tracking-tight">Dues payments</h1>
      <p role="alert" className="mt-4 text-muted-foreground">We couldn’t load payments from Zeffy. Please try again.</p>
      <Link href="/admin/dues" className="mt-4 inline-block text-primary underline">Try again</Link>
    </div>;
  }
  return <div>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{report.year} dues payments</h1>
        <p className="mt-2 text-sm text-muted-foreground">{report.rows.length} paid {report.rows.length === 1 ? "membership" : "memberships"} · Live from Zeffy</p>
      </div>
      <a href="/api/admin/dues/export" download className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Export CSV</a>
    </div>
    <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Paid {report.year} memberships. Dates are in Central Time.</caption>
        <thead className="border-b border-border bg-muted/40 text-muted-foreground"><tr>
          <th scope="col" className="px-5 py-3 font-medium">Member</th>
          <th scope="col" className="px-5 py-3 font-medium">Email</th>
          <th scope="col" className="whitespace-nowrap px-5 py-3 font-medium">Paid date</th>
        </tr></thead>
        <tbody className="divide-y divide-border">{report.rows.length ? report.rows.map(row => <tr key={row.id}>
          <td className="px-5 py-4 font-medium">{row.name || "Not provided"}</td>
          <td className="px-5 py-4">{row.email || "Not provided"}</td>
          <td className="whitespace-nowrap px-5 py-4"><time dateTime={new Date(row.paidAt * 1000).toISOString()}>{formatDuesPaidDate(row.paidAt)}</time></td>
        </tr>) : <tr><td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">No paid memberships yet.</td></tr>}</tbody>
      </table>
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Dates are in Central Time. Refunded or disputed payments are excluded.</p>
  </div>;
}
