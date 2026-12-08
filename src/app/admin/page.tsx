// Auth-dependent pages render at request time (Next 16 blocking route)
export const instant = false;
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { canApprove, STATUS_META, formatDate } from "@/lib/status";
import { updateUserRole } from "./actions";

const LEADER_TITLES = [
  { value: "MUSIC_LEADER", label: "Music Ministry Leader" },
  { value: "WORSHIP_DIRECTOR", label: "Worship Ministry Director" },
  { value: "MEDIA_LEADER", label: "Media Ministry Leader" },
  { value: "TREASURER", label: "Treasurer" },
];

const PLACEHOLDER_SECTIONS = [
  { title: "Custody: Release & Return", desc: "Log equipment in/out — Phase 3" },
  { title: "Equipment Inventory", desc: "Manage gear catalog — Phase 3" },
  { title: "Borrower Tracking", desc: "History per person/ministry — Phase 4" },
  { title: "Reports", desc: "Borrow frequency, damage log, outstanding — Phase 4" },
];

export default async function AdminPage() {
  const admin = await requireAdmin();

  const [users, requestCount, equipmentCount, pending] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.borrowRequest.count(),
    prisma.equipment.count(),
    prisma.borrowRequest.findMany({
      where: { status: { in: ["PENDING_MUSIC_APPROVAL", "PENDING_DIRECTOR_APPROVAL"] } },
      include: { submittedBy: true },
      orderBy: { updatedAt: "asc" },
    }),
  ]);

  const canMusic = await canApprove(admin, "PENDING_MUSIC_APPROVAL");
  const canDirector = await canApprove(admin, "PENDING_DIRECTOR_APPROVAL");
  const myApprovals = pending.filter(
    (r) =>
      (r.status === "PENDING_MUSIC_APPROVAL" && canMusic) ||
      (r.status === "PENDING_DIRECTOR_APPROVAL" && canDirector)
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Admin Panel</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Manage users, approvals, inventory, and reports.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Registered users</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {users.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Borrowing requests</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {requestCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Equipment items</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {equipmentCount}
          </p>
        </div>
      </div>

      {/* Approvals queue */}
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-900">
            Awaiting My Approval
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Open a request to review the agreement and sign.
          </p>
        </div>
        {myApprovals.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-zinc-500">
            Nothing waiting on you — great job! 🎉
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {myApprovals.map((r) => {
              const meta = STATUS_META[r.status]!;
              return (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/requests/${r.id}`}
                    className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-zinc-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        {r.reference} — {r.activity}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {r.submittedBy.name ?? r.submittedBy.email} ·{" "}
                        {formatDate(r.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${meta.cls}`}
                    >
                      {meta.label} →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Users management */}
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-900">Users</h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Promote core leaders to Admin and give them their leader title.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Leader title</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium text-zinc-900">
                    {u.name ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-zinc-600">{u.email}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        u.role === "ADMIN"
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {u.role === "ADMIN" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-zinc-600">
                    {u.role === "ADMIN"
                      ? LEADER_TITLES.find((t) => t.value === u.leaderTitle)
                          ?.label ?? "—"
                      : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <form
                      action={updateUserRole}
                      className="flex items-center justify-end gap-2"
                    >
                      <input type="hidden" name="userId" value={u.id} />
                      <select
                        name="role"
                        defaultValue={u.role}
                        className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
                      >
                        <option value="USER">User</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <select
                        name="leaderTitle"
                        defaultValue={u.leaderTitle ?? ""}
                        className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs"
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
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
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
      </div>

      {/* Coming soon sections */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLACEHOLDER_SECTIONS.map((s) => (
          <div
            key={s.title}
            className="rounded-xl border border-dashed border-zinc-300 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">{s.title}</h3>
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-zinc-500">
                Soon
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-zinc-500">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
