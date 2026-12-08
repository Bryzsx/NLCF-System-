import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { parseRange, loadRequests, tally } from "@/lib/reports";
import { STATUS_META, RETURN_LABELS, isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, KpiCard } from "@/components/ui";
import PrintButton from "@/components/PrintButton";

export const instant = false;

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const { fromStr, toStr, start, end } = parseRange(sp.from, sp.to);
  const rows = await loadRequests(start, end);

  const count = (statuses: string[]) => rows.filter((r) => statuses.includes(r.status)).length;
  const approvedOrLater = count(["APPROVED", "RELEASED", "RETURNED"]);
  const rejected = count(["REJECTED"]);
  const decided = approvedOrLater + rejected;
  const overdue = rows.filter((r) => isOverdue(r));

  const returns = rows
    .map((r) => ({ r, log: r.custodyLogs.find((l) => l.type === "RETURN") }))
    .filter((x) => x.log);
  const issues = returns.filter((x) => x.log!.status && x.log!.status !== "COMPLETE_GOOD");

  const byStatus = tally(rows, (r) => r.status);
  const byMinistry = tally(rows, (r) => r.ministry.trim() || "—");
  const borrowedRows = rows.filter((r) => ["RELEASED", "RETURNED"].includes(r.status));
  const items = tally(
    borrowedRows.flatMap((r) => r.equipmentItems),
    (i) => i.itemName.trim(),
    (i) => i.qty
  );
  const damagedItems = rows
    .flatMap((r) => r.equipmentItems.map((i) => ({ r, i })))
    .filter(({ i }) => i.conditionReturn && ["Poor", "Damaged"].includes(i.conditionReturn));

  const exportHref = `/admin/reports/export?from=${fromStr}&to=${toStr}`;
  const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");

  return (
    <div>
      <PageTitle
        title="Reports"
        subtitle={`Date of use ${formatDate(start)} – ${formatDate(end)}`}
      />

      {/* Filters */}
      <form
        action="/admin/reports"
        className="mb-6 flex flex-wrap items-end gap-3 rounded border border-zinc-200 bg-white p-4 shadow-sm print:hidden"
      >
        <label className="text-xs font-medium text-zinc-600">
          From
          <input
            type="date"
            name="from"
            defaultValue={fromStr}
            className="mt-1 block rounded border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-xs font-medium text-zinc-600">
          To
          <input
            type="date"
            name="to"
            defaultValue={toStr}
            className="mt-1 block rounded border border-zinc-300 px-2 py-1.5 text-sm"
          />
        </label>
        <button
          type="submit"
          className="rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Apply
        </button>
        <div className="ml-auto flex gap-2">
          <a
            href={exportHref}
            className="rounded border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            ⬇ Export CSV
          </a>
          <PrintButton label="Print report" />
        </div>
      </form>

      {/* Summary */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Requests" value={rows.length} />
        <KpiCard
          label="Approval rate"
          value={pct(approvedOrLater, decided)}
          hint={`${approvedOrLater} approved · ${rejected} rejected`}
        />
        <KpiCard
          label="Returns with issues"
          value={issues.length}
          hint={`of ${returns.length} return(s) logged`}
          tone={issues.length > 0 ? "warn" : "neutral"}
        />
        <KpiCard
          label="Overdue now"
          value={overdue.length}
          hint={`${count(["RELEASED"])} currently out`}
          tone={overdue.length > 0 ? "danger" : "neutral"}
        />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Panel title="By status">
          <CountTable
            head="Status"
            rows={byStatus.map(([k, n]) => [STATUS_META[k]?.label ?? k, n])}
            total={rows.length}
          />
        </Panel>
        <Panel title="By ministry / group">
          <CountTable head="Ministry" rows={byMinistry} total={rows.length} />
        </Panel>
        <Panel title="Most borrowed equipment">
          <CountTable head="Item" unit="Qty" rows={items.slice(0, 15)} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Return problems" badge={issues.length}>
          {issues.length === 0 ? (
            <Empty text="All logged returns were complete and in good condition." />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {issues.map(({ r, log }) => (
                <li key={r.id} className="px-4 py-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="font-medium text-brand hover:underline"
                    >
                      {r.reference}
                    </Link>
                    <span className="text-xs font-semibold text-amber-700">
                      {RETURN_LABELS[log!.status!] ?? log!.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {r.submittedBy.name ?? r.submittedBy.email} · {r.activity}
                  </p>
                  {log!.remarks && <p className="mt-1 text-zinc-700">{log!.remarks}</p>}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Items returned Poor / Damaged" badge={damagedItems.length}>
          {damagedItems.length === 0 ? (
            <Empty text="No items came back in poor or damaged condition." />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2">Item</th>
                  <th className="px-4 py-2">Released → Returned</th>
                  <th className="px-4 py-2">Request</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {damagedItems.map(({ r, i }) => (
                  <tr key={i.id}>
                    <td className="px-4 py-2">
                      {i.qty}× {i.itemName}
                    </td>
                    <td className="px-4 py-2 text-xs">
                      {i.conditionRelease} →{" "}
                      <span className="font-semibold text-red-700">{i.conditionReturn}</span>
                    </td>
                    <td className="px-4 py-2">
                      <Link
                        href={`/admin/borrowers/${r.submittedById}`}
                        className="text-brand hover:underline"
                      >
                        {r.submittedBy.name ?? r.submittedBy.email}
                      </Link>
                      <p className="text-xs text-zinc-500">{r.reference}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}

function CountTable({
  head,
  rows,
  total,
  unit = "Count",
}: {
  head: string;
  rows: [string, number][];
  total?: number;
  unit?: string;
}) {
  if (rows.length === 0) return <Empty text="No data for this period." />;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <th className="px-4 py-2">{head}</th>
          <th className="px-4 py-2 text-right">{unit}</th>
          {total !== undefined && <th className="px-4 py-2 text-right">%</th>}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">
        {rows.map(([k, n]) => (
          <tr key={k}>
            <td className="px-4 py-2 text-zinc-800">{k}</td>
            <td className="px-4 py-2 text-right font-medium tabular-nums">{n}</td>
            {total !== undefined && (
              <td className="px-4 py-2 text-right text-zinc-500 tabular-nums">
                {total ? Math.round((n / total) * 100) : 0}%
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="px-4 py-8 text-center text-sm text-zinc-500">{text}</p>;
}
