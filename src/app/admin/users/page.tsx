import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Panel, Alert, btn, selectCls, th, td } from "@/components/ui";
import { LEADER_TITLES } from "@/components/AppShell";
import { updateUserRole } from "../actions";

export const instant = false;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const admin = await requireAdmin();
  const { saved, error } = await searchParams;

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: { _count: { select: { requests: true } } },
  });
  const admins = users.filter((u) => u.role === "ADMIN");
  const titleHolder = (t: string) => admins.find((u) => u.leaderTitle === t);

  return (
    <div>
      <PageTitle
        title="Users & Roles"
        subtitle="Everyone who signs in starts as a member. Promote leaders to admin and give them their title — approvals follow the title."
      />

      {(saved || error) && (
        <div className="mb-4 space-y-3">
          {saved && <Alert tone="success" title="Changes saved." />}
          {error === "self" && (
            <Alert tone="danger" title="You can't remove your own admin access.">
              Ask another admin to change your role.
            </Alert>
          )}
        </div>
      )}

      {/* Who signs what */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        {(["MUSIC_LEADER", "WORSHIP_DIRECTOR"] as const).map((t) => {
          const holder = titleHolder(t);
          return (
            <div key={t} className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {LEADER_TITLES[t]} (approver)
              </p>
              <p className="mt-1 text-sm font-semibold text-zinc-900">
                {holder ? holder.name ?? holder.email : "Not assigned"}
              </p>
              {!holder && (
                <p className="mt-0.5 text-xs text-amber-700">
                  Until someone holds this title, any admin can approve this step.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <Panel title="All users" badge={users.length}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50">
              <tr>
                <th className={th}>Name</th>
                <th className={`${th} text-right`}>Requests</th>
                <th className={th}>Role & title</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-zinc-50">
                  <td className={td}>
                    <p className="max-w-[16rem] truncate font-medium text-zinc-900" title={u.name ?? undefined}>
                      {u.name ?? "—"}
                      {u.id === admin.id && (
                        <span className="ml-1.5 text-xs font-normal text-zinc-400">(you)</span>
                      )}
                    </p>
                    <p className="max-w-[16rem] truncate text-xs text-zinc-500" title={u.email}>
                      {u.email}
                    </p>
                  </td>
                  <td className={`${td} text-right tabular-nums text-zinc-600`}>
                    {u._count.requests}
                  </td>
                  <td className={td}>
                    <form action={updateUserRole} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <select
                        name="role"
                        defaultValue={u.role}
                        aria-label={`Role for ${u.name ?? u.email}`}
                        className={`${selectCls} min-h-10 px-2 text-xs`}
                      >
                        <option value="USER">Member</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <select
                        name="leaderTitle"
                        defaultValue={u.leaderTitle ?? ""}
                        aria-label={`Leader title for ${u.name ?? u.email}`}
                        className={`${selectCls} min-h-10 px-2 text-xs`}
                      >
                        <option value="">No title</option>
                        {Object.entries(LEADER_TITLES).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className={`${btn.primary} ${btn.sm} min-h-10`}>
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-400 md:hidden print:hidden">
          Scroll sideways to see every column →
        </p>
      </Panel>
      <p className="mt-3 text-xs text-zinc-500">
        Titles only apply to admins. Each approver title can be held by one person — assigning it
        to someone new removes it from the previous holder.
      </p>
    </div>
  );
}
