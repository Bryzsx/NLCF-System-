import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, EmptyState, btn, inputCls, th, td } from "@/components/ui";
import { UsersIcon } from "@/components/icons";

export const instant = false;

const ACTIVE = ["PENDING_BORROWER_SIGNATURE", "PENDING_MUSIC_APPROVAL", "PENDING_DIRECTOR_APPROVAL", "APPROVED", "RELEASED"];

export default async function BorrowersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const { q = "" } = await searchParams;
  const query = q.trim();

  const users = await prisma.user.findMany({
    where: {
      requests: { some: {} },
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { email: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: {
      requests: {
        select: {
          status: true,
          dateFrom: true,
          dateTo: true,
          createdAt: true,
          custodyLogs: { where: { type: "RETURN" }, select: { status: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const rows = users
    .map((u) => {
      const reqs = u.requests;
      const returned = reqs.filter((r) => r.status === "RETURNED").length;
      const active = reqs.filter((r) => ACTIVE.includes(r.status)).length;
      const overdue = reqs.filter((r) => isOverdue(r)).length;
      const issues = reqs.filter((r) =>
        r.custodyLogs.some((l) => l.status && l.status !== "COMPLETE_GOOD")
      ).length;
      const last = reqs.reduce<Date | null>(
        (max, r) => (!max || r.createdAt > max ? r.createdAt : max),
        null
      );
      return { u, total: reqs.length, returned, active, overdue, issues, last };
    })
    .sort((a, b) => (b.last?.getTime() ?? 0) - (a.last?.getTime() ?? 0));

  return (
    <div>
      <PageTitle
        title="Borrower History"
        subtitle="Every member who has borrowed equipment, with their track record"
      />

      <form className="mb-4 flex flex-wrap items-center gap-2" action="/admin/borrowers">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by name or email…"
          className={`${inputCls} min-h-10 w-full max-w-sm`}
        />
        <button type="submit" className={`${btn.primary} min-h-10`}>
          Search
        </button>
        {query && (
          <Link
            href="/admin/borrowers"
            className="inline-flex min-h-10 items-center rounded-md px-2 text-sm text-zinc-500 transition-colors hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Clear
          </Link>
        )}
      </form>

      <Panel title="Borrowers" badge={`${rows.length} borrower(s)`}>
        {rows.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="h-6 w-6" />}
            title={query ? "No borrowers match that search" : "No borrowers yet"}
            text={
              query
                ? "Try a different name or email, or clear the search."
                : "No one has borrowed equipment yet."
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Borrower</th>
                    <th className={`${th} text-right`}>Requests</th>
                    <th className={`${th} text-right`}>Active</th>
                    <th className={`${th} text-right`}>Returned</th>
                    <th className={`${th} text-right`}>Return issues</th>
                    <th className={`${th} text-right`}>Overdue now</th>
                    <th className={th}>Last request</th>
                    <th className={`${th} text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map(({ u, total, returned, active, overdue, issues, last }) => (
                    <tr key={u.id} className="transition-colors hover:bg-zinc-50">
                      <td className={td}>
                        <p className="max-w-[16rem] truncate font-medium text-zinc-900" title={u.name ?? undefined}>
                          {u.name ?? "—"}
                        </p>
                        <p className="max-w-[16rem] truncate text-xs text-zinc-500" title={u.email}>
                          {u.email}
                        </p>
                      </td>
                      <td className={`${td} text-right tabular-nums`}>{total}</td>
                      <td className={`${td} text-right tabular-nums`}>{active}</td>
                      <td className={`${td} text-right tabular-nums`}>{returned}</td>
                      <td className={`${td} text-right tabular-nums`}>
                        {issues > 0 ? (
                          <span className="font-semibold text-amber-700">{issues}</span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className={`${td} text-right tabular-nums`}>
                        {overdue > 0 ? (
                          <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            ⚠ {overdue}
                          </span>
                        ) : (
                          0
                        )}
                      </td>
                      <td className={`${td} whitespace-nowrap text-zinc-600`}>
                        {last ? formatDate(last) : "—"}
                      </td>
                      <td className={`${td} whitespace-nowrap text-right`}>
                        <Link
                          href={`/admin/borrowers/${u.id}`}
                          className="inline-flex min-h-10 items-center font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          History →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-400 md:hidden print:hidden">
              Scroll sideways to see every column →
            </p>
          </>
        )}
      </Panel>
    </div>
  );
}
