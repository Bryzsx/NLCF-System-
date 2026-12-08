import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import PrintButton from "@/components/PrintButton";
import {
  STATUS_META,
  CATEGORY_LABELS,
  SIGNER_LABELS,
  RETURN_LABELS,
  formatDate,
  formatTime,
  formatLogDate,
} from "@/lib/status";
import { AGREEMENT_INTRO, TERMS, ACKNOWLEDGMENT, APPROVAL_TEXT, reflow } from "@/lib/terms";

export const instant = false;

/**
 * Printable copy of the Equipment Borrowing and Accountability Agreement.
 * Rendered without the app shell so "Save as PDF" produces a clean document.
 */
export default async function PrintRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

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
  const sigFor = (role: string) => request.signatures.find((s) => s.signerRole === role);
  const borrowerSig = sigFor("BORROWER");
  const release = request.custodyLogs.find((l) => l.type === "RELEASE");
  const ret = request.custodyLogs.find((l) => l.type === "RETURN");

  const dateRange = request.dateTo
    ? `${formatDate(request.dateFrom)} – ${formatDate(request.dateTo)}`
    : formatDate(request.dateFrom);

  return (
    <div className="min-h-screen bg-zinc-200 py-6 print:bg-white print:py-0">
      {/* Toolbar (hidden when printing) */}
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between px-2 print:hidden">
        <Link
          href={`/dashboard/requests/${request.id}`}
          className="text-sm text-zinc-600 hover:text-zinc-900"
        >
          ← Back to request
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[210mm] bg-white px-[14mm] py-[12mm] text-[12.5px] leading-5 text-zinc-900 shadow print:max-w-none print:px-0 print:py-0 print:shadow-none">
        {/* Letterhead */}
        <header className="flex items-center gap-4 border-b-2 border-zinc-900 pb-3">
          <Image
            src="/nlcf-logo.jpg"
            alt="NLCF logo"
            width={64}
            height={64}
            className="h-16 w-16 rounded-full object-cover"
          />
          <div className="flex-1 text-center">
            <p className="text-sm font-bold uppercase tracking-wide">
              New Life in Christ Fellowship, Inc.
            </p>
            <p className="text-xs text-zinc-600">Mother Church</p>
            <p className="text-xs font-semibold uppercase tracking-widest">Worship Ministry</p>
            <h1 className="mt-2 text-base font-bold uppercase tracking-wide">
              Equipment Borrowing and Accountability Agreement
            </h1>
          </div>
          <div className="w-24 whitespace-nowrap text-right text-[10px] text-zinc-500">
            {request.reference}
          </div>
        </header>

        <p className="mt-2 text-right text-[11px] text-zinc-500">
          Status: <span className="font-semibold text-zinc-800">{meta.label}</span>
        </p>

        {/* Details */}
        <table className="mt-2 w-full border-collapse">
          <tbody>
            <Row label="Activity" value={request.activity} />
            <Row label="Requesting Ministry / Group" value={request.ministry} />
            <Row label="Date of Use" value={dateRange} />
            <Row label="Venue" value={request.venue} />
            <Row
              label="Setup / Service Time"
              value={`${formatTime(request.setupTime)} / ${formatTime(request.serviceTime)}`}
            />
          </tbody>
        </table>

        <p className="mt-3 whitespace-pre-line">{reflow(AGREEMENT_INTRO)}</p>

        {/* Equipment */}
        {(["MUSICAL", "TECHNICAL"] as const).map((cat) => {
          const items = request.equipmentItems.filter((e) => e.category === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat} className="mt-4 break-inside-avoid">
              <h2 className="font-bold">{CATEGORY_LABELS[cat]}</h2>
              <table className="mt-1 w-full border-collapse border border-zinc-400">
                <thead>
                  <tr className="bg-zinc-100 text-left">
                    <th className="w-12 border border-zinc-400 px-2 py-1">Qty</th>
                    <th className="border border-zinc-400 px-2 py-1">Equipment</th>
                    <th className="w-32 border border-zinc-400 px-2 py-1">Upon Release</th>
                    <th className="w-32 border border-zinc-400 px-2 py-1">Upon Return</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="border border-zinc-400 px-2 py-1 text-center">{item.qty}</td>
                      <td className="border border-zinc-400 px-2 py-1">{item.itemName}</td>
                      <td className="border border-zinc-400 px-2 py-1">{item.conditionRelease}</td>
                      <td className="border border-zinc-400 px-2 py-1">
                        {item.conditionReturn ?? ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}

        {/* Terms */}
        <section className="mt-5">
          <h2 className="font-bold">TERMS AND ACCOUNTABILITY</h2>
          <p className="italic">The borrower agrees to the following conditions:</p>
          <ol className="mt-2 space-y-2">
            {TERMS.map((t) => (
              <li key={t.title} className="break-inside-avoid">
                <p className="font-semibold">{t.title}</p>
                <p className="whitespace-pre-line">{reflow(t.body)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Acknowledgment */}
        <section className="mt-5 break-inside-avoid">
          <h2 className="font-bold">ACKNOWLEDGMENT AND UNDERTAKING</h2>
          <p className="mt-1 whitespace-pre-line">{reflow(ACKNOWLEDGMENT)}</p>
          <div className="mt-3 w-1/2">
            <SignatureLine
              label={SIGNER_LABELS.BORROWER}
              name={request.submittedBy.name ?? request.submittedBy.email}
              sub={request.ministry}
              sig={borrowerSig}
            />
          </div>
        </section>

        {/* Approvals */}
        <section className="mt-5 break-inside-avoid">
          <h2 className="font-bold">APPROVED BY — WORSHIP MINISTRY</h2>
          <p className="mt-1 whitespace-pre-line">{reflow(APPROVAL_TEXT)}</p>
          <div className="mt-3 grid grid-cols-2 gap-8">
            {(["MUSIC_LEADER", "WORSHIP_DIRECTOR"] as const).map((role) => {
              const sig = sigFor(role);
              return (
                <SignatureLine
                  key={role}
                  label={SIGNER_LABELS[role]}
                  name={sig?.user.name ?? ""}
                  sig={sig}
                />
              );
            })}
          </div>
        </section>

        {/* Release / return */}
        <section className="mt-5 break-inside-avoid">
          <h2 className="font-bold">EQUIPMENT RELEASE AND RETURN</h2>
          <table className="mt-1 w-full border-collapse border border-zinc-400">
            <thead>
              <tr className="bg-zinc-100 text-left">
                <th className="w-24 border border-zinc-400 px-2 py-1"></th>
                <th className="border border-zinc-400 px-2 py-1">Custodian</th>
                <th className="border border-zinc-400 px-2 py-1">Date</th>
                <th className="border border-zinc-400 px-2 py-1">Time</th>
                <th className="border border-zinc-400 px-2 py-1">Status / Remarks</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-zinc-400 px-2 py-1 font-semibold">Released</td>
                <td className="border border-zinc-400 px-2 py-1">{release?.actorName ?? ""}</td>
                <td className="border border-zinc-400 px-2 py-1">{formatLogDate(release?.date)}</td>
                <td className="border border-zinc-400 px-2 py-1">
                  {release?.time ? formatTime(release.time) : ""}
                </td>
                <td className="border border-zinc-400 px-2 py-1">{release?.remarks ?? ""}</td>
              </tr>
              <tr>
                <td className="border border-zinc-400 px-2 py-1 font-semibold">Returned</td>
                <td className="border border-zinc-400 px-2 py-1">{ret?.actorName ?? ""}</td>
                <td className="border border-zinc-400 px-2 py-1">{formatLogDate(ret?.date)}</td>
                <td className="border border-zinc-400 px-2 py-1">
                  {ret?.time ? formatTime(ret.time) : ""}
                </td>
                <td className="border border-zinc-400 px-2 py-1">
                  {ret?.status ? RETURN_LABELS[ret.status] ?? ret.status : ""}
                  {ret?.remarks ? ` — ${ret.remarks}` : ""}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {request.status === "REJECTED" && request.rejectionReason && (
          <p className="mt-4 border border-red-300 px-3 py-2 text-red-800">
            <span className="font-semibold">Rejected:</span> {request.rejectionReason}
          </p>
        )}

        <footer className="mt-6 border-t border-zinc-300 pt-2 text-center text-[10px] text-zinc-500">
          {request.reference} · Submitted {formatDate(request.createdAt)} · Generated{" "}
          {formatDate(new Date())} by the NLCF Equipment Borrowing System
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr>
      <td className="w-48 py-0.5 pr-3 align-top text-zinc-600">{label}:</td>
      <td className="border-b border-zinc-300 py-0.5 font-medium">{value}</td>
    </tr>
  );
}

function SignatureLine({
  label,
  name,
  sub,
  sig,
}: {
  label: string;
  name: string;
  sub?: string;
  sig?: { image: string; signedAt: Date };
}) {
  return (
    <div>
      <div className="flex h-16 items-end justify-center">
        {sig && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sig.image} alt={`Signature of ${name}`} className="max-h-16" />
        )}
      </div>
      <div className="border-t border-zinc-900 pt-1 text-center">
        <p className="font-semibold">{name || " "}</p>
        {sub && <p className="text-[11px] text-zinc-600">{sub}</p>}
        <p className="text-[11px] uppercase tracking-wide text-zinc-600">{label}</p>
        <p className="text-[11px] text-zinc-500">
          {sig ? `Signed ${formatDate(sig.signedAt)}` : "Date: ____________"}
        </p>
      </div>
    </div>
  );
}
