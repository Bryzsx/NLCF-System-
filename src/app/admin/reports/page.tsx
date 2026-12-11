import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { parseRange, loadRequests, tally } from "@/lib/reports";
import { STATUS_META, RETURN_LABELS, isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, KpiCard, EmptyState, btn, inputCls, th, td } from "@/components/ui";
import { ChartIcon, CheckIcon, AlertIcon } from "@/components/icons";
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
          <input type="date" name="from" defaultValue={fromStr} className={`${inputCls} mt-1 min-h-10`} />
        </label>
        <label className="text-xs font-medium text-zinc-600">
          To
          <input type="date" name="to" defaultValue={toStr} className={`${inputCls} mt-1 min-h-10`} />
        </label>
        <button type="submit" className={`${btn.primary} min-h-10`}>
          Apply
        </button>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <a href={exportHref} className={`${btn.secondary} min-h-10`}>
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
            <Empty
              icon={<CheckIcon className="h-6 w-6" />}
              title="No return problems"
              text="All logged returns were complete and in good condition."
            />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {issues.map(({ r, log }) => (
                <li key={r.id} className="px-4 py-3 text-sm">
                  <div className="flex flex-wrap justify-between gap-x-2 gap-y-1">
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="font-medium text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {r.reference}
                    </Link>
                    <span className="whitespace-nowrap text-xs font-semibold text-amber-700">
                      {RETURN_LABELS[log!.status!] ?? log!.status}
                    </span>
                  </div>
                  <p
                    className="line-clamp-2 text-xs text-zinc-500"
                    title={`${r.submittedBy.name ?? r.submittedBy.email} · ${r.activity}`}
                  >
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
            <Empty
              icon={<AlertIcon className="h-6 w-6" />}
              title="Nothing came back damaged"
              text="No items came back in poor or damaged condition."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Item</th>
                    <th className={`${th} whitespace-nowrap`}>Released → Returned</th>
                    <th className={th}>Request</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {damagedItems.map(({ r, i }) => (
                    <tr key={i.id} className="transition-colors hover:bg-zinc-50">
                      <td className={`${td} whitespace-nowrap tabular-nums`}>
                        {i.qty}× {i.itemName}
                      </td>
                      <td className={`${td} whitespace-nowrap text-xs`}>
                        {i.conditionRelease} →{" "}
                        <span className="font-semibold text-red-700">{i.conditionReturn}</span>
                      </td>
                      <td className={td}>
                        <Link
                          href={`/admin/borrowers/${r.submittedById}`}
                          className="text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {r.submittedBy.name ?? r.submittedBy.email}
                        </Link>
                        <p className="text-xs text-zinc-500">{r.reference}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
  if (rows.length === 0)
    return <Empty icon={<ChartIcon className="h-6 w-6" />} title="No data for this period" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50">
          <tr>
            <th className={th}>{head}</th>
            <th className={`${th} text-right`}>{unit}</th>
            {total !== undefined && <th className={`${th} text-right`}>%</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map(([k, n]) => (
            <tr key={k} className="transition-colors hover:bg-zinc-50">
              <td className={`${td} max-w-[16rem] truncate text-zinc-800`} title={k}>
                {k}
              </td>
              <td className={`${td} text-right font-medium tabular-nums`}>{n}</td>
              {total !== undefined && (
                <td className={`${td} text-right tabular-nums text-zinc-500`}>
                  {total ? Math.round((n / total) * 100) : 0}%
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ title, text, icon }: { title: string; text?: string; icon?: React.ReactNode }) {
  return <EmptyState icon={icon} title={title} text={text} />;
}
