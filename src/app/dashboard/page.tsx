import Link from "next/link";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { isOverdue, formatDate } from "@/lib/status";
import {
  PageTitle,
  Panel,
  KpiCard,
  StatusBadge,
  EmptyState,
  Alert,
  btn,
  greeting,
  th,
  td,
} from "@/components/ui";
import { PenIcon, TruckIcon, CheckIcon, InboxIcon, PlusIcon } from "@/components/icons";
import { approvalsWaitingFor } from "@/components/AppShell";

export const instant = false;

const IN_PROGRESS = [
  "PENDING_BORROWER_SIGNATURE",
  "PENDING_MUSIC_APPROVAL",
  "PENDING_DIRECTOR_APPROVAL",
  "APPROVED",
];

export default async function DashboardPage() {
  const user = await requireUser();

  const [myRequests, toApprove] = await Promise.all([
    prisma.borrowRequest.findMany({
      where: { submittedById: user.id },
      include: { equipmentItems: { select: { qty: true } } },
      orderBy: { createdAt: "desc" },
    }),
    user.role === "ADMIN" ? approvalsWaitingFor(user) : Promise.resolve(0),
  ]);

  const toSign = myRequests.filter((r) => r.status === "PENDING_BORROWER_SIGNATURE");
  const inProgress = myRequests.filter((r) => IN_PROGRESS.includes(r.status)).length;
  const out = myRequests.filter((r) => r.status === "RELEASED");
  const overdue = out.filter((r) => isOverdue(r));
  const returned = myRequests.filter((r) => r.status === "RETURNED").length;
  const firstName = user.name?.split(" ")[0] ?? "there";

  return (
    <div>
      <PageTitle
        title="Dashboard"
        subtitle={`${greeting(firstName)} — here's where your borrowing requests stand.`}
        actions={
          <Link href="/dashboard/requests/new" className={btn.success}>
            <PlusIcon /> New Request
          </Link>
        }
      />

      {/* Things that need the user's attention */}
      <div className="mb-6 space-y-3 empty:hidden">
        {toSign.length > 0 && (
          <Alert
            tone="warn"
            title={`${toSign.length} request(s) need your signature`}
            action={
              <Link href={`/dashboard/requests/${toSign[0].id}#sign`} className={btn.primary}>
                Sign now
              </Link>
            }
          >
            Approvers can&apos;t review a request until you sign the agreement.
          </Alert>
        )}
        {overdue.length > 0 && (
          <Alert tone="danger" title={`${overdue.length} borrowed item set(s) are overdue`}>
            Please return the equipment to the Worship Ministry custodian as soon as possible.
          </Alert>
        )}
        {toApprove > 0 && (
          <Alert
            tone="info"
            title={`${toApprove} request(s) are waiting for your approval`}
            action={
              <Link href="/admin#approvals" className={btn.primary}>
                Review
              </Link>
            }
          />
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Needs my signature"
          value={toSign.length}
          icon={<PenIcon className="h-5 w-5" />}
          tone={toSign.length ? "warn" : "neutral"}
        />
        <KpiCard
          label="In progress"
          value={inProgress}
          hint="Signing & approvals"
          icon={<InboxIcon className="h-5 w-5" />}
        />
        <KpiCard
          label="Out with me"
          value={out.length}
          hint={overdue.length ? `${overdue.length} overdue` : "Not yet returned"}
          icon={<TruckIcon className="h-5 w-5" />}
          tone={overdue.length ? "danger" : "brand"}
        />
        <KpiCard
          label="Completed"
          value={returned}
          hint="Returned"
          icon={<CheckIcon className="h-5 w-5" />}
          tone="success"
        />
      </div>

      <Panel id="my-requests" title="My Requests" badge={myRequests.length}>
        {myRequests.length === 0 ? (
          <EmptyState
            icon={<InboxIcon className="h-6 w-6" />}
            title="No borrowing requests yet"
            text="Fill in the digital agreement, sign it on screen, and track approvals here."
            action={
              <Link href="/dashboard/requests/new" className={btn.success}>
                <PlusIcon /> Create your first request
              </Link>
            }
          />
        ) : (
          <>
            {/* Desktop table — scrolls inside the panel on narrow widths */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Reference</th>
                    <th className={th}>Activity</th>
                    <th className={th}>Date of use</th>
                    <th className={`${th} text-right`}>Items</th>
                    <th className={th}>Status</th>
                    <th className={th}>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {myRequests.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-zinc-50">
                      <td
                        className={`${td} whitespace-nowrap font-medium tabular-nums text-zinc-900`}
                      >
                        {r.reference}
                      </td>
                      <td className={`${td} max-w-[240px] text-zinc-700`}>
                        <span className="block truncate font-medium" title={r.activity}>
                          {r.activity}
                        </span>
                        <span className="block truncate text-xs text-zinc-500" title={r.venue}>
                          {r.venue}
                        </span>
                      </td>
                      <td className={`${td} whitespace-nowrap tabular-nums text-zinc-600`}>
                        {formatDate(r.dateFrom)}
                      </td>
                      <td className={`${td} text-right tabular-nums text-zinc-600`}>
                        {r.equipmentItems.reduce((n, i) => n + i.qty, 0)}
                      </td>
                      <td className={td}>
                        <StatusBadge status={r.status} overdue={isOverdue(r)} />
                      </td>
                      <td className={`${td} text-right`}>
                        <Link
                          href={`/dashboard/requests/${r.id}`}
                          className="whitespace-nowrap font-semibold text-brand transition-colors hover:text-brand-dark hover:underline"
                        >
                          {r.status === "PENDING_BORROWER_SIGNATURE" ? "Sign →" : "View →"}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-zinc-100 md:hidden">
              {myRequests.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/requests/${r.id}`}
                    className="block rounded-md px-4 py-3 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand active:bg-zinc-100"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 truncate font-medium text-zinc-900" title={r.activity}>
                        {r.activity}
                      </p>
                      <span className="text-brand" aria-hidden>
                        ›
                      </span>
                    </div>
                    <p className="truncate text-xs tabular-nums text-zinc-500" title={r.venue}>
                      {r.reference} · {formatDate(r.dateFrom)}
                      {r.venue ? ` · ${r.venue}` : ""}
                    </p>
                    <div className="mt-1.5">
                      <StatusBadge status={r.status} overdue={isOverdue(r)} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
    </div>
  );
}
