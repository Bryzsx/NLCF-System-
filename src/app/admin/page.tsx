import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { canApprove, isOverdue, formatDate } from "@/lib/status";
import {
  PageTitle,
  Panel,
  KpiCard,
  StatusBadge,
  EmptyState,
  btn,
  greeting,
  th,
  td,
} from "@/components/ui";
import { PenIcon, TruckIcon, AlertIcon, BoxIcon, CheckIcon, ChartIcon } from "@/components/icons";

export const instant = false;

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [pending, approved, outOnLoan, availableCount, equipmentCount] = await Promise.all([
    prisma.borrowRequest.findMany({
      where: { status: { in: ["PENDING_MUSIC_APPROVAL", "PENDING_DIRECTOR_APPROVAL"] } },
      include: { submittedBy: true },
      orderBy: { dateFrom: "asc" },
    }),
    prisma.borrowRequest.findMany({
      where: { status: "APPROVED" },
      include: { submittedBy: true },
      orderBy: { dateFrom: "asc" },
    }),
    prisma.borrowRequest.findMany({
      where: { status: "RELEASED" },
      include: { submittedBy: true },
      orderBy: { dateFrom: "asc" },
    }),
    prisma.equipment.count({ where: { status: "AVAILABLE" } }),
    prisma.equipment.count(),
  ]);

  const [canMusic, canDirector] = await Promise.all([
    canApprove(admin, "PENDING_MUSIC_APPROVAL"),
    canApprove(admin, "PENDING_DIRECTOR_APPROVAL"),
  ]);
  const isMine = (status: string) =>
    (status === "PENDING_MUSIC_APPROVAL" && canMusic) ||
    (status === "PENDING_DIRECTOR_APPROVAL" && canDirector);
  const mine = pending.filter((r) => isMine(r.status));
  const overdue = outOnLoan.filter((r) => isOverdue(r));
  const firstName = admin.name?.split(" ")[0] ?? "Admin";

  return (
    <div>
      <PageTitle
        title="Control Panel"
        subtitle={`${greeting(firstName)} — approvals, releases and returns at a glance.`}
        actions={
          <Link href="/admin/reports" className={btn.secondary}>
            <ChartIcon /> Reports
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard
          label="Waiting for me"
          value={mine.length}
          hint={`${pending.length} pending in total`}
          href="#approvals"
          icon={<PenIcon className="h-5 w-5" />}
          tone={mine.length ? "warn" : "neutral"}
        />
        <KpiCard
          label="Ready to release"
          value={approved.length}
          hint="Approved, not yet handed out"
          href="#release"
          icon={<CheckIcon className="h-5 w-5" />}
          tone={approved.length ? "success" : "neutral"}
        />
        <KpiCard
          label="Out on loan"
          value={outOnLoan.length}
          hint={overdue.length ? `${overdue.length} overdue` : "None overdue"}
          href="#on-loan"
          icon={overdue.length ? <AlertIcon className="h-5 w-5" /> : <TruckIcon className="h-5 w-5" />}
          tone={overdue.length ? "danger" : "brand"}
        />
        <KpiCard
          label="Equipment available"
          value={`${availableCount}/${equipmentCount}`}
          hint="In the inventory"
          href="/admin/inventory"
          icon={<BoxIcon className="h-5 w-5" />}
        />
      </div>

      <div className="mb-6">
        <Panel id="approvals" title="Pending approvals" badge={`${mine.length} for you`}>
          {pending.length === 0 ? (
            <EmptyState
              icon={<CheckIcon className="h-6 w-6" />}
              title="All caught up"
              text="No requests are waiting for approval."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Request</th>
                    <th className={`${th} hidden md:table-cell`}>Borrower</th>
                    <th className={`${th} hidden sm:table-cell`}>Date of use</th>
                    <th className={th}>Stage</th>
                    <th className={th}>
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {pending.map((r) => {
                    const yours = isMine(r.status);
                    return (
                      <tr
                        key={r.id}
                        className={`transition-colors ${yours ? "bg-amber-50/40 hover:bg-amber-50" : "hover:bg-zinc-50"}`}
                      >
                        <td className={td}>
                          <p className="max-w-[16rem] truncate font-medium text-zinc-900" title={r.activity}>
                            {r.activity}
                          </p>
                          <p className="text-xs text-zinc-500">{r.reference}</p>
                        </td>
                        <td className={`${td} hidden text-zinc-700 md:table-cell`}>
                          {r.submittedBy.name ?? r.submittedBy.email}
                          <p className="text-xs text-zinc-500">{r.ministry}</p>
                        </td>
                        <td className={`${td} hidden whitespace-nowrap text-zinc-600 sm:table-cell`}>
                          {formatDate(r.dateFrom)}
                        </td>
                        <td className={td}>
                          <StatusBadge status={r.status} />
                        </td>
                        <td className={`${td} whitespace-nowrap text-right`}>
                          <Link
                            href={`/dashboard/requests/${r.id}#approve`}
                            className={
                              yours
                                ? `${btn.primary} ${btn.sm} min-h-10`
                                : "inline-flex min-h-10 items-center font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            }
                          >
                            {yours ? "Review & sign" : "View"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="release" title="Ready to release" badge={approved.length}>
          {approved.length === 0 ? (
            <EmptyState title="Nothing to hand out" text="Approved requests appear here until released." />
          ) : (
            <RequestList
              rows={approved.map((r) => ({
                r,
                right: <span className={`${btn.success} ${btn.sm}`}>Release</span>,
                sub: `${r.submittedBy.name ?? r.submittedBy.email} · use ${formatDate(r.dateFrom)}`,
              }))}
            />
          )}
        </Panel>

        <Panel id="on-loan" title="Out on loan" badge={outOnLoan.length}>
          {outOnLoan.length === 0 ? (
            <EmptyState title="Nothing is out" text="Released equipment appears here until checked back in." />
          ) : (
            <RequestList
              rows={outOnLoan.map((r) => ({
                r,
                right: <StatusBadge status="RELEASED" overdue={isOverdue(r)} />,
                sub: `${r.submittedBy.name ?? r.submittedBy.email} · due ${formatDate(r.dateTo ?? r.dateFrom)}`,
              }))}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}

function RequestList({
  rows,
}: {
  rows: { r: { id: string; reference: string; activity: string }; sub: string; right: React.ReactNode }[];
}) {
  return (
    <ul className="divide-y divide-zinc-100">
      {rows.map(({ r, sub, right }) => (
        <li key={r.id}>
          <Link
            href={`/dashboard/requests/${r.id}#custody`}
            className="flex items-center justify-between gap-3 rounded-md px-4 py-3 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-900" title={r.activity}>
                {r.activity} <span className="font-normal text-zinc-400">· {r.reference}</span>
              </p>
              <p className="truncate text-xs text-zinc-500" title={sub}>
                {sub}
              </p>
            </div>
            <div className="shrink-0">{right}</div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
