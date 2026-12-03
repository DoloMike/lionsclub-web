import { PrintDuesButton } from "@/components/dues/DuesActions";

export function DuesPaperForm({ year, amount }: { year?: number; amount?: string }) {
  return (
    <section id="dues-paper-form" aria-labelledby="dues-paper-title"
      className="rounded-2xl border border-border bg-background p-6 print:border-0">
      <p className="text-sm font-semibold">Lewisport Lions Club</p>
      <h2 id="dues-paper-title" className="mt-1 text-2xl font-bold">Paper dues form</h2>
      <p className="mt-3 text-sm">Print this form, fill it out by hand, and return it with your check to the club treasurer. For a family rate or another amount, confirm your total with the club first.</p>
      <p className="mt-2 text-sm">Mail to Lewisport Lions, PO Box 14, Lewisport, KY 42351.</p>
      <dl className="my-5 grid gap-4 text-sm">
        {[
          ["Membership year", year ?? ""], ["Member name", ""], ["Email", ""],
          ["Mailing address", ""], ["City, state and ZIP", ""], ["Amount enclosed", ""],
        ].map(([label, value]) => (
          <div key={label} className="flex items-end gap-3"><dt>{label}</dt>
            <dd className="min-h-6 flex-1 border-b border-current">{value}</dd>
          </div>
        ))}
      </dl>
      {amount && <p className="mb-4 text-sm">Standard annual dues: {amount}.</p>}
      <PrintDuesButton />
    </section>
  );
}
