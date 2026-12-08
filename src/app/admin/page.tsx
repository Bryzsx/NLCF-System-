import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { canApprove, isOverdue, STATUS_META, formatDate } from "@/lib/status";
import { PageTitle, Panel, StatCard, greeting } from "@/components/ui";
import { updateUserRole } from "./actions";

const LEADER_TITLES = [
  { value: "MUSIC_LEADER", label: "Music Ministry Leader" },
  { value: "WORSHIP_DIRECTOR", label: "Worship Ministry Director" },
  { value: "MEDIA_LEADER", label: "Media Ministry Leader" },
  { value: "TREASURER", label: "Treasurer" },
];

export const instant = false;

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [users, requestCount, equipmentCount, outCount, availableCount, pending, outOnLoan] =
    await Promise.all([
      prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.borrowRequest.count(),
      prisma.equipment.count(),
      prisma.borrowRequest.count({ where: { status: "RELEASED" } }),
      prisma.equipment.count({ where: { status: "AVAILABLE" } }),
      prisma.borrowRequest.findMany({
        where: {
          status: { in: ["PENDING_MUSIC_APPROVAL", "PENDING_DIRECTOR_APPROVAL"] },
        },
        include: { submittedBy: true },
        orderBy: { updatedAt: "asc" },
      }),
      prisma.borrowRequest.findMany({
        where: { status: "RELEASED" },
        include: { submittedBy: true },
        orderBy: { dateFrom: "asc" },
      }),
    ]);

  const overdueList = outOnLoan.filter((r) => isOverdue(r));

  const canMusic = await canApprove(admin, "PENDING_MUSIC_APPROVAL");
  const canDirector = await canApprove(admin, "PENDING_DIRECTOR_APPROVAL");
  const myApprovals = pending.filter(
    (r) =>
      (r.status === "PENDING_MUSIC_APPROVAL" && canMusic) ||
      (r.status === "PENDING_DIRECTOR_APPROVAL" && canDirector)
  );

  const adminCount = users.filter((u) => u.role === "ADMIN").length;
  const firstName = admin.name?.split(" ")[0] ?? "Admin";

  return (
    <div>
      <PageTitle title="Control Panel" subtitle={greeting(firstName)} />

      {/* Stat cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Users and Roles"
          href="#users"
          cta="Manage users"
          items={[
            { text: `${users.length} registered user(s)` },
            { text: `${adminCount} admin(s)` },
            { text: `${users.length - adminCount} member(s)` },
          ]}
        />
        <StatCard
          title="Borrowing Requests"
          href="#approvals"
          cta="View approvals"
          items={[
            { text: `${requestCount} total request(s)` },
            {
              text: `${myApprovals.length} waiting for approval`,
              warn: myApprovals.length > 0,
            },
            {
              text: `${overdueList.length} overdue return(s)`,
              warn: overdueList.length > 0,
            },
          ]}
        />
        <StatCard
          title="Equipment Inventory"
          href="/admin/inventory"
          cta="Manage inventory"
          items={[
            { text: `${equipmentCount} item(s) in inventory` },
            { text: `${availableCount} available now` },
            { text: `${outCount} request(s) currently out`, warn: outCount > 0 },
          ]}
        />
      </div>

      {/* Approvals */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel id="approvals" title="For your approval" badge={`${myApprovals.length} waiting`}>
            {myApprovals.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-2xl" aria-hidden>✓</p>
                <p className="mt-1 text-sm text-zinc-500">
                  Nothing is waiting for approval.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      <th className="px-4 py-2.5">Borrower</th>
                      <th className="px-4 py-2.5">Request</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {myApprovals.map((r) => {
                      const meta = STATUS_META[r.status]!;
                      return (
                        <tr key={r.id} className="hover:bg-zinc-50">
                          <td className="px-4 py-2.5 font-medium text-zinc-900">
                            {r.submittedBy.name ?? r.submittedBy.email}
                          </td>
                          <td className="px-4 py-2.5 text-zinc-700">
                            {r.reference} — {r.activity}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Link
                              href={`/dashboard/requests/${r.id}`}
                              className="font-semibold text-brand hover:underline"
                            >
                              Review →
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

        {/* Out on loan / overdue */}
        <Panel
          id="on-loan"
          title="Out on Loan"
          badge={`${outOnLoan.length} out`}
        >
          {outOnLoan.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-zinc-500">
              Nothing is currently out on loan.
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {outOnLoan.map((r) => {
                const late = isOverdue(r);
                return (
                  <li key={r.id}>
                    <Link
                      href={`/dashboard/requests/${r.id}`}
                      className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-zinc-50"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-900">
                          {r.reference}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {r.submittedBy.name ?? r.submittedBy.email} · due{" "}
                          {formatDate(r.dateTo ?? r.dateFrom)}
                        </p>
                      </div>
                      {late ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          ⚠ Overdue
                        </span>
                      ) : (
                        <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-medium text-cyan-700">
                          Out
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      {/* Users */}
      <Panel id="users" title="Users and Roles" badge={`${users.length} users`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Leader Title</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-2.5 font-medium text-zinc-900">
                    {u.name ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-zinc-600">{u.email}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.role === "ADMIN"
                          ? "bg-brand text-white"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {u.role === "ADMIN" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-600">
                    {u.role === "ADMIN"
                      ? LEADER_TITLES.find((t) => t.value === u.leaderTitle)
                          ?.label ?? "—"
                      : "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <form
                      action={updateUserRole}
                      className="flex items-center justify-end gap-2"
                    >
                      <input type="hidden" name="userId" value={u.id} />
                      <select
                        name="role"
                        defaultValue={u.role}
                        className="rounded border border-zinc-300 px-2 py-1.5 text-xs"
                      >
                        <option value="USER">User</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <select
                        name="leaderTitle"
                        defaultValue={u.leaderTitle ?? ""}
                        className="rounded border border-zinc-300 px-2 py-1.5 text-xs"
                      >
                        <option value="">No title</option>
                        {LEADER_TITLES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="rounded bg-success px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <p className="mt-6 text-center text-xs text-zinc-400">
        Signed in as {admin.email}
        {" · "}
        <Link href="/dashboard" className="text-brand hover:underline">
          Go to my dashboard
        </Link>
      </p>
    </div>
  );
}
