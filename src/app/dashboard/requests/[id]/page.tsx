import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  signAsBorrower,
  approveRequest,
  rejectRequest,
  releaseEquipment,
  returnEquipment,
  cancelRequest,
} from "../actions";
import SignaturePad from "@/components/SignaturePad";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";
import { PageTitle, Alert, StatusBadge, btn, inputCls, selectCls } from "@/components/ui";
import { PrintIcon, CheckIcon } from "@/components/icons";
import {
  STATUS_FLOW,
  STATUS_META,
  CATEGORY_LABELS,
  SIGNER_LABELS,
  canApprove,
  signerRoleFor,
  isOverdue,
  RETURN_LABELS,
  formatDate,
  formatTime,
  formatLogDate,
} from "@/lib/status";
import { AGREEMENT_INTRO, TERMS, ACKNOWLEDGMENT, APPROVAL_TEXT, reflow } from "@/lib/terms";

export const instant = false;

const CANCELLABLE = [
  "PENDING_BORROWER_SIGNATURE",
  "PENDING_MUSIC_APPROVAL",
  "PENDING_DIRECTOR_APPROVAL",
  "APPROVED",
];

/** "What happens next" copy while the request sits at an approval step. */
const PENDING_APPROVER_COPY: Record<string, string> = {
  PENDING_MUSIC_APPROVAL: "Waiting for the Music Leader's approval",
  PENDING_DIRECTOR_APPROVAL: "Waiting for the Worship Director's approval",
};

/** Today's date in the Philippines as YYYY-MM-DD (for date inputs). */
function todayPH() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

export default async function RequestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;

  const request = await prisma.borrowRequest.findUnique({
    where: { id },
    include: {
      equipmentItems: true,
      signatures: { include: { user: true }, orderBy: { signedAt: "asc" } },
      custodyLogs: { orderBy: { createdAt: "asc" } },
      submittedBy: true,
    },
  });

  if (!request) notFound();
  if (request.submittedById !== user.id && user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const meta = STATUS_META[request.status] ?? STATUS_META.DRAFT;
  const isBorrower = request.submittedById === user.id;
  const isAdmin = user.role === "ADMIN";
  const pendingApproverRole = signerRoleFor(request.status);
  const mayApprove = await canApprove(user, request.status);
  const overdue = isOverdue(request);
  const sigFor = (role: string) => request.signatures.find((s) => s.signerRole === role);
  const borrowerSig = sigFor("BORROWER");
  const canCancel = (isBorrower || isAdmin) && CANCELLABLE.includes(request.status);

  const mustSign = isBorrower && request.status === "PENDING_BORROWER_SIGNATURE";
  const mustApprove = mayApprove && !!pendingApproverRole;
  const mustRelease = isAdmin && request.status === "APPROVED";
  const mustReturn = isAdmin && request.status === "RELEASED";

  const dateRange = request.dateTo
    ? `${formatDate(request.dateFrom)} – ${formatDate(request.dateTo)}`
    : formatDate(request.dateFrom);
  const itemCount = request.equipmentItems.reduce((n, i) => n + i.qty, 0);

  /** Copy for an approval slot that isn't the current signer's turn yet. */
  const waitingNote = (role: "MUSIC_LEADER" | "WORSHIP_DIRECTOR") => {
    if (request.status === `PENDING_${role === "MUSIC_LEADER" ? "MUSIC" : "DIRECTOR"}_APPROVAL`) {
      return "Pending approval…";
    }
    if (meta.failed) return "—";
    if (request.status === "PENDING_BORROWER_SIGNATURE") {
      return "Waiting for the borrower to sign first.";
    }
    if (role === "WORSHIP_DIRECTOR") return "Comes after the Music Leader signs.";
    return "Not yet approved";
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle
        back={{ href: isAdmin && !isBorrower ? "/admin" : "/dashboard", label: isAdmin && !isBorrower ? "Control Panel" : "Dashboard" }}
        title={request.activity}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-medium text-zinc-700">{request.reference}</span>
            <span aria-hidden>·</span>
            <span>
              by {request.submittedBy.name ?? request.submittedBy.email} · {dateRange}
            </span>
            <StatusBadge status={request.status} overdue={overdue} />
          </span>
        }
        actions={
          <>
            <Link href={`/print/requests/${request.id}`} className={btn.secondary}>
              <PrintIcon /> Print / PDF
            </Link>
            {canCancel && (
              <form action={cancelRequest}>
                <input type="hidden" name="requestId" value={request.id} />
                <ConfirmButton
                  message="Cancel this borrowing request? This can't be undone."
                  className={`${btn.secondary} text-red-600! hover:bg-red-50!`}
                  pendingLabel="Cancelling…"
                >
                  Cancel request
                </ConfirmButton>
              </form>
            )}
          </>
        }
      />

      {/* ── What happens next ─────────────────────────── */}
      <div className="mb-6 space-y-3">
        {error === "sign" && (
          <Alert
            tone="danger"
            title="A drawn signature is required to continue."
            action={
              <a href={mustApprove ? "#approve" : "#sign"} className={btn.primary}>
                Go to signature ↓
              </a>
            }
          >
            Draw your signature in the box below, then press the sign button — everything else you
            entered stays as it is.
          </Alert>
        )}
        {error && error !== "sign" && (
          <Alert tone="danger" title="Something didn't go through">
            Please review this page and try again — nothing has been lost.
          </Alert>
        )}
        {request.status === "REJECTED" && (
          <Alert tone="danger" title="This request was rejected">
            {request.rejectionReason}
          </Alert>
        )}
        {request.status === "CANCELLED" && (
          <Alert tone="info" title="This request was cancelled." />
        )}
        {overdue && (
          <Alert tone="warn" title="Overdue">
            The equipment was due back {formatDate(request.dateTo ?? request.dateFrom)} and
            hasn&apos;t been checked in yet.
          </Alert>
        )}
        {mustSign && (
          <Alert
            tone="warn"
            title="Your signature is needed"
            action={<a href="#sign" className={btn.primary}>Read &amp; sign ↓</a>}
          >
            Review the terms below, then sign to send the request for approval.
          </Alert>
        )}
        {mustApprove && (
          <Alert
            tone="warn"
            title={`Waiting for your approval as ${SIGNER_LABELS[pendingApproverRole!]}`}
            action={<a href="#approve" className={btn.primary}>Review &amp; sign ↓</a>}
          />
        )}
        {!mustSign && !mustApprove && PENDING_APPROVER_COPY[request.status] && (
          <Alert tone="info" title={PENDING_APPROVER_COPY[request.status]}>
            {isBorrower
              ? "You've signed the agreement — an approver reviews it next, and you'll get a notification once it's approved."
              : "The request is queued with the approver for this step."}
          </Alert>
        )}
        {mustRelease && (
          <Alert
            tone="success"
            title="Approved — ready to release"
            action={<a href="#custody" className={btn.success}>Log release ↓</a>}
          >
            Check the items with the borrower, then log the hand-over.
          </Alert>
        )}
        {mustReturn && (
          <Alert
            tone="info"
            title="Equipment is out"
            action={<a href="#custody" className={btn.primary}>Check in ↓</a>}
          >
            When it comes back, record the condition of each item.
          </Alert>
        )}
        {!isAdmin && request.status === "APPROVED" && (
          <Alert tone="success" title="Approved!">
            Coordinate with the Worship Ministry custodian to pick up the equipment.
          </Alert>
        )}
      </div>

      <Timeline status={request.status} />

      {/* ── The Agreement ─────────────────────────────── */}
      <article className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:p-8">
        <header className="border-b-2 border-navy-dark pb-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
            New Life in Christ Fellowship, Inc.
          </p>
          <p className="text-xs text-zinc-600">Mother Church</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-zinc-900">
            Worship Ministry
          </p>
          <h2 className="mt-3 text-base font-bold uppercase tracking-wide text-navy-dark sm:text-lg">
            Equipment Borrowing and Accountability Agreement
          </h2>
        </header>

        <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <Detail label="Activity" value={request.activity} />
          <Detail label="Requesting Ministry / Group" value={request.ministry} />
          <Detail label="Date of Use" value={dateRange} tabular />
          <Detail label="Venue" value={request.venue} />
          <Detail label="Setup Time" value={formatTime(request.setupTime)} tabular />
          <Detail label="Service Time" value={formatTime(request.serviceTime)} tabular />
        </dl>

        <p className="mt-6 whitespace-pre-line rounded-md bg-zinc-50 px-4 py-3 text-sm leading-6 text-zinc-700">
          {reflow(AGREEMENT_INTRO)}
        </p>

        <section className="mt-6">
          <h3 className="text-sm font-bold text-zinc-900">
            Equipment <span className="font-normal text-zinc-500">({itemCount} item{itemCount === 1 ? "" : "s"})</span>
          </h3>
          {(["MUSICAL", "TECHNICAL"] as const).map((cat) => {
            const items = request.equipmentItems.filter((e) => e.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat} className="mt-3 overflow-x-auto">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {CATEGORY_LABELS[cat]}
                </p>
                <table className="mt-1 w-full min-w-[340px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-300 text-left text-xs text-zinc-500">
                      <th className="w-12 py-2 pr-3 font-medium">Qty</th>
                      <th className="py-2 pr-3 font-medium">Equipment</th>
                      <th className="py-2 pr-3 font-medium">On release</th>
                      <th className="py-2 font-medium">On return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-b border-zinc-100">
                        <td className="py-2 pr-3 tabular-nums">{item.qty}</td>
                        <td className="py-2 pr-3 text-zinc-900">{item.itemName}</td>
                        <td className="py-2 pr-3">{item.conditionRelease}</td>
                        <td
                          className={`py-2 ${
                            item.conditionReturn && item.conditionReturn !== item.conditionRelease
                              ? "font-semibold text-amber-700"
                              : "text-zinc-600"
                          }`}
                        >
                          {item.conditionReturn ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </section>

        {/* Terms */}
        <section className="mt-8">
          <h3 className="text-sm font-bold text-zinc-900">Terms and Accountability</h3>
          <p className="mt-1 text-sm italic text-zinc-600">
            The borrower agrees to the following conditions:
          </p>
          <ol className="mt-3 grid gap-4 md:grid-cols-2">
            {TERMS.map((t) => (
              <li key={t.title} className="rounded-md border border-zinc-100 p-3">
                <p className="text-sm font-semibold text-zinc-900">{t.title}</p>
                <p className="mt-1 text-sm leading-6 text-zinc-700">{reflow(t.body)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Acknowledgment + borrower signature */}
        <section id="sign" className="mt-8 scroll-mt-28 border-t border-zinc-200 pt-6">
          <h3 className="text-sm font-bold text-zinc-900">Acknowledgment and Undertaking</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-700">
            {reflow(ACKNOWLEDGMENT)}
          </p>

          <div
            className={`mt-4 rounded-lg border p-4 ${
              mustSign ? "border-amber-300 bg-amber-50/40 ring-2 ring-amber-200" : "border-zinc-200"
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {SIGNER_LABELS.BORROWER}
            </p>
            <p className="mt-2 text-sm text-zinc-900">
              <span className="text-zinc-500">Name:</span>{" "}
              {request.submittedBy.name ?? request.submittedBy.email}
              <span className="mx-2 text-zinc-300">|</span>
              <span className="text-zinc-500">Position / Role:</span> {request.ministry}
            </p>
            <div className="mt-3">
              {borrowerSig ? (
                <SignatureShow sig={borrowerSig} />
              ) : mustSign ? (
                <SignaturePad action={signAsBorrower} submitLabel="I agree — Sign Agreement">
                  <input type="hidden" name="requestId" value={request.id} />
                </SignaturePad>
              ) : (
                <p className="text-sm italic text-zinc-500">Awaiting borrower signature…</p>
              )}
            </div>
          </div>
        </section>

        {/* Approvals */}
        <section id="approve" className="mt-8 scroll-mt-28">
          <h3 className="text-sm font-bold text-zinc-900">Approved by — Worship Ministry</h3>
          <p className="mt-1 text-sm leading-6 text-zinc-700">{reflow(APPROVAL_TEXT)}</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(["MUSIC_LEADER", "WORSHIP_DIRECTOR"] as const).map((role) => {
              const sig = sigFor(role);
              const mine = mustApprove && pendingApproverRole === role;
              return (
                <div
                  key={role}
                  className={`rounded-lg border p-4 ${
                    mine ? "border-amber-300 bg-amber-50/40 ring-2 ring-amber-200 sm:col-span-2" : "border-zinc-200"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    {SIGNER_LABELS[role]}
                  </p>
                  <div className="mt-3">
                    {sig ? (
                      <SignatureShow sig={sig} />
                    ) : mine ? (
                      <SignaturePad action={approveRequest} submitLabel="Approve & Sign">
                        <input type="hidden" name="requestId" value={request.id} />
                      </SignaturePad>
                    ) : (
                      <p className="text-sm italic text-zinc-500">{waitingNote(role)}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {mustApprove && (
            <details className="mt-4 rounded-lg border border-red-200 bg-red-50/50 p-4">
              <summary className="cursor-pointer text-sm font-medium text-red-700">
                Reject this request instead
              </summary>
              <form action={rejectRequest} className="mt-3 space-y-2">
                <input type="hidden" name="requestId" value={request.id} />
                <textarea
                  name="reason"
                  required
                  rows={2}
                  placeholder="Reason for rejection (the borrower will see this)…"
                  className={inputCls}
                />
                <SubmitButton className={btn.danger} pendingLabel="Rejecting…">
                  Reject Request
                </SubmitButton>
              </form>
            </details>
          )}
        </section>

        {/* Release & return custody */}
        <section id="custody" className="mt-8 scroll-mt-28 border-t border-zinc-200 pt-6">
          <h3 className="text-sm font-bold text-zinc-900">Equipment Release and Return</h3>

          {mustRelease && (
            <form
              action={releaseEquipment}
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4"
            >
              <p className="text-sm font-semibold text-emerald-900">Log equipment release</p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Custodian: {user.name ?? user.email} — confirms the equipment above was checked
                and handed to the borrower.
              </p>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <input type="hidden" name="requestId" value={request.id} />
                <label className="text-xs font-medium text-zinc-600">
                  Date
                  <input type="date" name="date" required defaultValue={todayPH()} className={`${selectCls} mt-1 block py-1.5`} />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Time
                  <input type="time" name="time" className={`${selectCls} mt-1 block py-1.5`} />
                </label>
                <SubmitButton className={btn.success} pendingLabel="Saving…">
                  Confirm Release
                </SubmitButton>
              </div>
            </form>
          )}

          {mustReturn && (
            <form
              action={returnEquipment}
              className="mt-4 rounded-lg border border-blue-200 bg-blue-50/60 p-4"
            >
              <p className="text-sm font-semibold text-blue-900">Check equipment back in</p>
              <input type="hidden" name="requestId" value={request.id} />

              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className="text-xs font-medium text-zinc-600">
                  Date
                  <input type="date" name="date" required defaultValue={todayPH()} className={`${selectCls} mt-1 block py-1.5`} />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Time
                  <input type="time" name="time" className={`${selectCls} mt-1 block py-1.5`} />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Overall status
                  <select name="returnStatus" defaultValue="COMPLETE_GOOD" className={`${selectCls} mt-1 block py-1.5`}>
                    <option value="COMPLETE_GOOD">Complete — all good</option>
                    <option value="COMPLETE_ISSUES">Complete — with issues</option>
                    <option value="INCOMPLETE">Incomplete (missing items)</option>
                    <option value="DAMAGED">Damaged</option>
                  </select>
                </label>
              </div>

              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Condition upon return
              </p>
              <div className="mt-2 space-y-2">
                {request.equipmentItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2"
                  >
                    <span className="text-sm text-zinc-700">
                      <span className="font-medium">{item.qty}×</span> {item.itemName}{" "}
                      <span className="text-xs text-zinc-400">(released: {item.conditionRelease})</span>
                    </span>
                    <select
                      name={`return-${item.id}`}
                      defaultValue={item.conditionRelease}
                      aria-label={`Return condition of ${item.itemName}`}
                      className={`${selectCls} px-2 py-1 text-xs`}
                    >
                      <option>Good</option>
                      <option>Fair</option>
                      <option>Poor</option>
                      <option>Damaged</option>
                    </select>
                  </div>
                ))}
              </div>

              <label className="mt-3 block text-xs font-medium text-zinc-600">
                Remarks
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="Missing accessories, damage notes, cleaning needed…"
                  className={`${inputCls} mt-1`}
                />
              </label>

              <SubmitButton className={`${btn.primary} mt-3`} pendingLabel="Saving…">
                Confirm Return
              </SubmitButton>
            </form>
          )}

          {request.status === "RELEASED" && !isAdmin && (
            <p className="mt-3 text-sm italic text-zinc-500">
              Equipment is out — return it to the custodian after the activity.
            </p>
          )}

          {request.custodyLogs.length > 0 ? (
            <ol className="mt-4 space-y-2">
              {request.custodyLogs.map((log) => (
                <li
                  key={log.id}
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    log.type === "RELEASE"
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-blue-200 bg-blue-50/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-semibold text-zinc-900">
                      <CheckIcon className="h-4 w-4 text-emerald-600" />
                      {log.type === "RELEASE" ? "Equipment released" : "Equipment returned"}
                      {log.status && (
                        <span className="font-normal text-zinc-600">
                          · {RETURN_LABELS[log.status] ?? log.status}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatLogDate(log.date)}
                      {log.time ? ` · ${formatTime(log.time)}` : ""}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">Logged by {log.actorName}</p>
                  {log.remarks && <p className="mt-1 text-sm text-zinc-700">Remarks: {log.remarks}</p>}
                </li>
              ))}
            </ol>
          ) : (
            !mustRelease && (
              <p className="mt-3 text-sm italic text-zinc-500">
                {meta.failed ? "No equipment was released." : "Not released yet."}
              </p>
            )
          )}
        </section>

        <footer className="mt-8 border-t border-zinc-200 pt-4 text-center text-xs tabular-nums text-zinc-400">
          {request.reference} · Submitted {formatDate(request.createdAt)}
        </footer>
      </article>
    </div>
  );
}

/** Progress stepper: Borrower signs → Music Leader → Director → Release → Return. */
function Timeline({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.DRAFT;
  const current = status === "RELEASED" ? 5 : meta.step;
  return (
    <ol className="mb-6 grid grid-cols-5 gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-4 shadow-sm sm:px-6">
      {STATUS_FLOW.map((step, i) => {
        const n = i + 1;
        const done = !meta.failed && (meta.done || current > n);
        const active = !meta.failed && !meta.done && current === n;
        return (
          <li key={step.key} className="relative flex min-w-0 flex-col items-center text-center">
            {i > 0 && (
              <span
                aria-hidden
                className={`absolute right-1/2 top-3.5 h-0.5 w-full ${done || active ? "bg-success" : "bg-zinc-200"}`}
              />
            )}
            <span
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                done
                  ? "bg-success text-white"
                  : active
                    ? "bg-brand text-white ring-4 ring-brand/20"
                    : "bg-zinc-100 text-zinc-400"
              }`}
            >
              {done ? <CheckIcon className="h-4 w-4" /> : n}
            </span>
            <span
              className={`mt-1.5 text-[11px] leading-tight sm:text-xs ${
                active ? "font-semibold text-zinc-900" : done ? "text-zinc-600" : "text-zinc-400"
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Detail({
  label,
  value,
  tabular,
}: {
  label: string;
  value: string;
  tabular?: boolean;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className={`break-words font-medium text-zinc-900 ${tabular ? "tabular-nums" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

function SignatureShow({
  sig,
}: {
  sig: { image: string; signedAt: Date; user: { name: string | null } };
}) {
  return (
    <div className="flex items-end gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={sig.image}
        alt={`Signature of ${sig.user.name ?? "signer"}`}
        className="h-16 max-w-[60%] rounded border border-zinc-200 bg-white px-2"
      />
      <div className="text-sm">
        <p className="font-medium text-zinc-900">{sig.user.name ?? "—"}</p>
        <p className="text-xs text-zinc-500">Signed {formatDate(sig.signedAt)}</p>
      </div>
    </div>
  );
}
