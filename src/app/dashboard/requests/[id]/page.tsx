import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { signAsBorrower, approveRequest, rejectRequest, releaseEquipment, returnEquipment } from "../actions";
import SignaturePad from "@/components/SignaturePad";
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
} from "@/lib/status";
import { AGREEMENT_INTRO, TERMS, ACKNOWLEDGMENT, APPROVAL_TEXT } from "@/lib/terms";

export const instant = false;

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
  const currentStep = meta.step;
  const pendingApproverRole = signerRoleFor(request.status);
  const mayApprove = await canApprove(user, request.status);
  const isAdmin = user.role === "ADMIN";
  const overdue = isOverdue(request);
  const borrowerSig = request.signatures.find((s) => s.signerRole === "BORROWER");
  const musicSig = request.signatures.find((s) => s.signerRole === "MUSIC_LEADER");
  const directorSig = request.signatures.find((s) => s.signerRole === "WORSHIP_DIRECTOR");

  const dateRange = request.dateTo
    ? `${formatDate(request.dateFrom)} – ${formatDate(request.dateTo)}`
    : formatDate(request.dateFrom);

  const categories = ["MUSICAL", "TECHNICAL"] as const;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link
            href="/dashboard"
            className="text-sm text-zinc-500 hover:text-zinc-700"
          >
            ← Back to dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-900">
            {request.reference}
          </h1>
          <p className="text-sm text-zinc-600">{request.activity}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${meta.cls}`}
        >
          {meta.label}
        </span>
      </div>

      {error === "sign" && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          A drawn signature is required to continue.
        </p>
      )}

      {request.status === "REJECTED" && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span className="font-semibold">Rejected:</span>{" "}
          {request.rejectionReason}
        </div>
      )}

      {overdue && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          ⚠ Overdue — equipment was due back{" "}
          {formatDate(request.dateTo ?? request.dateFrom)} and has not been
          returned yet.
        </div>
      )}

      {/* Progress timeline */}
      <div className="rounded-xl border border-zinc-200 bg-white px-6 py-4">
        <ol className="flex flex-wrap gap-x-6 gap-y-2">
          {STATUS_FLOW.map((step, i) => {
            const stepNo = i + 1;
            const done = currentStep > stepNo || meta.done;
            const active = currentStep === stepNo && !meta.failed;
            return (
              <li key={step.key} className="flex items-center gap-2 text-sm">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    meta.failed
                      ? "bg-zinc-100 text-zinc-400"
                      : done
                        ? "bg-emerald-500 text-white"
                        : active
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-100 text-zinc-400"
                  }`}
                >
                  {done ? "✓" : stepNo}
                </span>
                <span
                  className={
                    active
                      ? "font-medium text-zinc-900"
                      : done
                        ? "text-zinc-600"
                        : "text-zinc-400"
                  }
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {/* ── The Agreement ─────────────────────────────────────── */}
      <article className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        {/* Letterhead */}
        <header className="border-b-2 border-zinc-900 pb-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-900">
            New Life in Christ Fellowship, Inc.
          </p>
          <p className="text-xs text-zinc-600">Mother Church</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-zinc-900">
            Worship Ministry
          </p>
          <h2 className="mt-4 text-lg font-bold uppercase tracking-wide text-zinc-900">
            Equipment Borrowing and Accountability Agreement
          </h2>
        </header>

        {/* Request details */}
        <section className="mt-6">
          <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            <Detail label="Activity" value={request.activity} />
            <Detail label="Requesting Ministry / Group" value={request.ministry} />
            <Detail label="Date of Use" value={dateRange} />
            <Detail label="Venue" value={request.venue} />
            <Detail label="Setup Time" value={formatTime(request.setupTime)} />
            <Detail label="Service Time" value={formatTime(request.serviceTime)} />
          </dl>
        </section>

        <p className="mt-5 whitespace-pre-line rounded-lg bg-zinc-50 px-4 py-3 text-sm leading-6 text-zinc-700">
          {AGREEMENT_INTRO}
        </p>

        {/* Equipment tables */}
        {categories.map((cat) => {
          const items = request.equipmentItems.filter((e) => e.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat} className="mt-6">
              <h3 className="text-sm font-bold text-zinc-900">
                {CATEGORY_LABELS[cat]}
              </h3>
              <table className="mt-2 w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-300 text-left text-xs uppercase tracking-wide text-zinc-500">
                    <th className="py-2 pr-3 font-medium">Qty</th>
                    <th className="py-2 pr-3 font-medium">Equipment</th>
                    <th className="py-2 pr-3 font-medium">Condition Upon Release</th>
                    <th className="py-2 font-medium">Condition Upon Return</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b border-zinc-100">
                      <td className="py-2 pr-3">{item.qty}</td>
                      <td className="py-2 pr-3 text-zinc-900">{item.itemName}</td>
                      <td className="py-2 pr-3">{item.conditionRelease}</td>
                      <td className="py-2 text-zinc-500">
                        {item.conditionReturn ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}

        {/* Terms */}
        <section className="mt-8">
          <h3 className="text-sm font-bold text-zinc-900">
            TERMS AND ACCOUNTABILITY
          </h3>
          <p className="mt-1 text-sm italic text-zinc-600">
            The borrower agrees to the following conditions:
          </p>
          <ol className="mt-3 space-y-4">
            {TERMS.map((t) => (
              <li key={t.title}>
                <p className="text-sm font-semibold text-zinc-900">{t.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-zinc-700">
                  {t.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Acknowledgment + borrower signature */}
        <section className="mt-8 border-t border-zinc-200 pt-6">
          <h3 className="text-sm font-bold text-zinc-900">
            ACKNOWLEDGMENT AND UNDERTAKING
          </h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-700">
            {ACKNOWLEDGMENT}
          </p>

          <div className="mt-4 rounded-lg border border-zinc-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Borrower / Requesting Party
            </p>
            <p className="mt-2 text-sm text-zinc-900">
              <span className="text-zinc-500">Name:</span>{" "}
              {request.submittedBy.name ?? request.submittedBy.email}
            </p>
            <p className="text-sm text-zinc-900">
              <span className="text-zinc-500">Position/Role:</span> {request.ministry}
            </p>

            <div className="mt-3">
              {borrowerSig ? (
                <SignatureShow sig={borrowerSig} />
              ) : isBorrower && request.status === "PENDING_BORROWER_SIGNATURE" ? (
                <div className="mt-2">
                  <p className="mb-2 text-sm font-medium text-zinc-900">
                    Sign here:
                  </p>
                  <SignaturePad action={signAsBorrower} submitLabel="Sign Agreement">
                    <input type="hidden" name="requestId" value={request.id} />
                  </SignaturePad>
                </div>
              ) : (
                <p className="mt-2 text-sm italic text-zinc-500">
                  Awaiting borrower signature…
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Approvals */}
        <section className="mt-6">
          <h3 className="text-sm font-bold text-zinc-900">
            APPROVED BY — WORSHIP MINISTRY
          </h3>
          <p className="mt-1 whitespace-pre-line text-sm leading-6 text-zinc-700">
            {APPROVAL_TEXT}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ApprovalBlock
              role="MUSIC_LEADER"
              sig={musicSig}
              pending={request.status === "PENDING_MUSIC_APPROVAL"}
              mayApprove={mayApprove && pendingApproverRole === "MUSIC_LEADER"}
              requestId={request.id}
            />
            <ApprovalBlock
              role="WORSHIP_DIRECTOR"
              sig={directorSig}
              pending={request.status === "PENDING_DIRECTOR_APPROVAL"}
              mayApprove={mayApprove && pendingApproverRole === "WORSHIP_DIRECTOR"}
              requestId={request.id}
            />
          </div>

          {/* Reject option for the current approver */}
          {mayApprove && pendingApproverRole && (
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
                  placeholder="Reason for rejection…"
                  className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm focus:border-red-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-500"
                >
                  Reject Request
                </button>
              </form>
            </details>
          )}
        </section>

        {/* Release & return custody */}
        <section className="mt-8 border-t border-zinc-200 pt-6">
          <h3 className="text-sm font-bold text-zinc-900">
            EQUIPMENT RELEASE AND RETURN
          </h3>

          {/* Release form — custodian logs hand-out when APPROVED */}
          {request.status === "APPROVED" && isAdmin && (
            <form
              action={releaseEquipment}
              className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4"
            >
              <p className="text-sm font-semibold text-emerald-800">
                Log equipment release
              </p>
              <p className="mt-0.5 text-xs text-emerald-700">
                Custodian: {user.name ?? user.email} — confirms the equipment
                was handed to the borrower.
              </p>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <input type="hidden" name="requestId" value={request.id} />
                <label className="text-xs font-medium text-zinc-600">
                  Date
                  <input
                    type="date"
                    name="date"
                    required
                    className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Time
                  <input
                    type="time"
                    name="time"
                    className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded bg-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Confirm Release →
                </button>
              </div>
            </form>
          )}

          {request.status === "APPROVED" && !isAdmin && (
            <p className="mt-3 text-sm italic text-zinc-500">
              Approved — awaiting equipment release by the custodian.
            </p>
          )}

          {/* Return form — custodian checks equipment back in when RELEASED */}
          {request.status === "RELEASED" && isAdmin && (
            <form
              action={returnEquipment}
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50/60 p-4"
            >
              <p className="text-sm font-semibold text-amber-800">
                Check equipment back in
              </p>
              <input type="hidden" name="requestId" value={request.id} />

              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className="text-xs font-medium text-zinc-600">
                  Date
                  <input
                    type="date"
                    name="date"
                    required
                    className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Time
                  <input
                    type="time"
                    name="time"
                    className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  />
                </label>
                <label className="text-xs font-medium text-zinc-600">
                  Overall status
                  <select
                    name="returnStatus"
                    defaultValue="COMPLETE_GOOD"
                    className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm"
                  >
                    <option value="COMPLETE_GOOD">Complete — all good</option>
                    <option value="COMPLETE_ISSUES">Complete — with issues</option>
                    <option value="INCOMPLETE">Incomplete (missing items)</option>
                    <option value="DAMAGED">Damaged</option>
                  </select>
                </label>
              </div>

              {/* Per-item condition upon return */}
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                  Condition upon return
                </p>
                <div className="mt-2 space-y-2">
                  {request.equipmentItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded border border-zinc-200 bg-white px-3 py-2"
                    >
                      <span className="text-sm text-zinc-700">
                        <span className="font-medium">{item.qty}×</span>{" "}
                        {item.itemName}{" "}
                        <span className="text-xs text-zinc-400">
                          (released: {item.conditionRelease})
                        </span>
                      </span>
                      <select
                        name={`return-${item.id}`}
                        defaultValue={item.conditionRelease}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs"
                      >
                        <option>Good</option>
                        <option>Fair</option>
                        <option>Poor</option>
                        <option>Damaged</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <label className="mt-3 block text-xs font-medium text-zinc-600">
                Remarks
                <textarea
                  name="remarks"
                  rows={2}
                  placeholder="Missing accessories, damage notes, cleaning needed…"
                  className="mt-1 block w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </label>

              <button
                type="submit"
                className="mt-3 rounded bg-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              >
                Confirm Return ✓
              </button>
            </form>
          )}

          {request.status === "RELEASED" && !isAdmin && (
            <p className="mt-3 text-sm italic text-zinc-500">
              Equipment is out — awaiting return check-in by the custodian.
            </p>
          )}

          {/* Custody log history */}
          {request.custodyLogs.length > 0 && (
            <div className="mt-4 space-y-2">
              {request.custodyLogs.map((log) => (
                <div
                  key={log.id}
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    log.type === "RELEASE"
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-blue-200 bg-blue-50/50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-zinc-900">
                      {log.type === "RELEASE"
                        ? "✓ Equipment released"
                        : "✓ Equipment returned"}
                      {log.status && (
                        <span className="ml-2 font-normal text-zinc-600">
                          ({RETURN_LABELS[log.status] ?? log.status})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {log.date}
                      {log.time ? ` · ${formatTime(log.time)}` : ""}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">
                    Logged by {log.actorName}
                  </p>
                  {log.remarks && (
                    <p className="mt-1 text-sm text-zinc-700">
                      Remarks: {log.remarks}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-8 border-t border-zinc-200 pt-4 text-center text-xs text-zinc-400">
          {request.reference} · Submitted {formatDate(request.createdAt)}
        </footer>
      </article>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-zinc-500">{label}:</dt>
      <dd className="font-medium text-zinc-900">{value}</dd>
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
        className="h-16 rounded border border-zinc-200 bg-white px-2"
      />
      <div className="text-sm">
        <p className="font-medium text-zinc-900">{sig.user.name ?? "—"}</p>
        <p className="text-xs text-zinc-500">{formatDate(sig.signedAt)}</p>
      </div>
    </div>
  );
}

function ApprovalBlock({
  role,
  sig,
  pending,
  mayApprove,
  requestId,
}: {
  role: string;
  sig: { image: string; signedAt: Date; user: { name: string | null } } | undefined;
  pending: boolean;
  mayApprove: boolean;
  requestId: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {SIGNER_LABELS[role]}
      </p>
      <div className="mt-3">
        {sig ? (
          <SignatureShow sig={sig} />
        ) : mayApprove ? (
          <div>
            <p className="mb-2 text-sm font-medium text-zinc-900">Approve & sign:</p>
            <SignaturePad action={approveRequest} submitLabel="Approve & Sign">
              <input type="hidden" name="requestId" value={requestId} />
            </SignaturePad>
          </div>
        ) : (
          <p className="text-sm italic text-zinc-500">
            {pending ? "Pending approval…" : "Not yet approved"}
          </p>
        )}
      </div>
    </div>
  );
}
