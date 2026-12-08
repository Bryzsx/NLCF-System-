import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel } from "@/components/ui";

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

      <form className="mb-4 flex gap-2" action="/admin/borrowers">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search by name or email…"
          className="w-full max-w-sm rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Search
        </button>
        {query && (
          <Link
            href="/admin/borrowers"
            className="self-center text-sm text-zinc-500 hover:text-zinc-800"
          >
            Clear
          </Link>
        )}
      </form>

      <Panel title="Borrowers" badge={`${rows.length} borrower(s)`}>
        {rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-zinc-500">
            {query ? "No borrowers match that search." : "No one has borrowed equipment yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2.5">Borrower</th>
                  <th className="px-4 py-2.5 text-right">Requests</th>
                  <th className="px-4 py-2.5 text-right">Active</th>
                  <th className="px-4 py-2.5 text-right">Returned</th>
                  <th className="px-4 py-2.5 text-right">Return issues</th>
                  <th className="px-4 py-2.5 text-right">Overdue now</th>
                  <th className="px-4 py-2.5">Last request</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {rows.map(({ u, total, returned, active, overdue, issues, last }) => (
                  <tr key={u.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-zinc-900">{u.name ?? "—"}</p>
                      <p className="text-xs text-zinc-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{total}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{active}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{returned}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {issues > 0 ? (
                        <span className="font-semibold text-amber-700">{issues}</span>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {overdue > 0 ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                          ⚠ {overdue}
                        </span>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600">
                      {last ? formatDate(last) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Link
                        href={`/admin/borrowers/${u.id}`}
                        className="font-semibold text-brand hover:underline"
                      >
                        History →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
