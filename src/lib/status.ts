import { prisma } from "@/lib/prisma";

// ─── Status workflow ─────────────────────────────────────────────
// PENDING_BORROWER_SIGNATURE → PENDING_MUSIC_APPROVAL →
// PENDING_DIRECTOR_APPROVAL → APPROVED → RELEASED → RETURNED
// (+ REJECTED, CANCELLED)

export const STATUS_FLOW = [
  { key: "BORROWER_SIGN", label: "Borrower signs" },
  { key: "MUSIC_APPROVAL", label: "Music Leader" },
  { key: "DIRECTOR_APPROVAL", label: "Director" },
  { key: "RELEASE", label: "Release" },
  { key: "RETURN", label: "Return" },
] as const;

export const STATUS_META: Record<
  string,
  { label: string; cls: string; step: number; done?: boolean; failed?: boolean }
> = {
  DRAFT: { label: "Draft", cls: "bg-zinc-100 text-zinc-700", step: 0 },
  PENDING_BORROWER_SIGNATURE: {
    label: "Waiting for borrower signature",
    cls: "bg-amber-100 text-amber-800",
    step: 1,
  },
  PENDING_MUSIC_APPROVAL: {
    label: "Music Leader review",
    cls: "bg-blue-100 text-blue-800",
    step: 2,
  },
  PENDING_DIRECTOR_APPROVAL: {
    label: "Director review",
    cls: "bg-indigo-100 text-indigo-800",
    step: 3,
  },
  APPROVED: { label: "Approved — awaiting release", cls: "bg-emerald-100 text-emerald-800", step: 4 },
  RELEASED: { label: "Equipment out", cls: "bg-cyan-100 text-cyan-800", step: 4 },
  RETURNED: { label: "Returned", cls: "bg-emerald-100 text-emerald-800", step: 5, done: true },
  REJECTED: { label: "Rejected", cls: "bg-red-100 text-red-800", step: 0, failed: true },
  CANCELLED: { label: "Cancelled", cls: "bg-zinc-100 text-zinc-500", step: 0, failed: true },
};

export const CATEGORY_LABELS: Record<string, string> = {
  MUSICAL: "Musical Instruments",
  TECHNICAL: "Technical and Media Equipment",
};

export const SIGNER_LABELS: Record<string, string> = {
  BORROWER: "Borrower / Requesting Party",
  MUSIC_LEADER: "Music Ministry Leader",
  WORSHIP_DIRECTOR: "Worship Ministry Director",
};

export const RETURN_LABELS: Record<string, string> = {
  COMPLETE_GOOD: "Complete — all good",
  COMPLETE_ISSUES: "Complete — with issues",
  INCOMPLETE: "Incomplete",
  DAMAGED: "Damaged",
};

export function formatDate(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
}

/** Custody log dates are stored as typed ("2026-10-24" from a date input, or legacy text). */
export function formatLogDate(d: string | null | undefined) {
  if (!d) return "";
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? formatDate(`${d}T12:00:00+08:00`) : d;
}

export function formatTime(t: string | null | undefined) {
  if (!t) return "—";
  // Accepts "16:00" (from <input type=time>) or already-formatted strings
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return t;
  let h = parseInt(m[1], 10);
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m[2]} ${ampm}`;
}

type UserRow = { id: string; role: string; leaderTitle: string | null };

/**
 * Can this user approve the given status step?
 * Respects leader titles; if NO admin holds the required title yet,
 * any admin may approve (so the flow never gets stuck).
 */
export async function canApprove(user: UserRow, status: string): Promise<boolean> {
  if (user.role !== "ADMIN") return false;

  if (status === "PENDING_MUSIC_APPROVAL") {
    if (user.leaderTitle === "MUSIC_LEADER") return true;
    const holder = await prisma.user.findFirst({
      where: { role: "ADMIN", leaderTitle: "MUSIC_LEADER" },
      select: { id: true },
    });
    return !holder;
  }

  if (status === "PENDING_DIRECTOR_APPROVAL") {
    if (user.leaderTitle === "WORSHIP_DIRECTOR") return true;
    const holder = await prisma.user.findFirst({
      where: { role: "ADMIN", leaderTitle: "WORSHIP_DIRECTOR" },
      select: { id: true },
    });
    return !holder;
  }

  return false;
}

export function signerRoleFor(status: string): string | null {
  if (status === "PENDING_MUSIC_APPROVAL") return "MUSIC_LEADER";
  if (status === "PENDING_DIRECTOR_APPROVAL") return "WORSHIP_DIRECTOR";
  return null;
}

/** Overdue = equipment out (RELEASED) and the use date has passed. */
export function isOverdue(r: {
  status: string;
  dateFrom: Date;
  dateTo: Date | null;
}): boolean {
  if (r.status !== "RELEASED") return false;
  const due = r.dateTo ?? r.dateFrom;
  // Dates of use are stored as UTC midnight of the calendar day. Overdue only
  // after that day ends in the Philippines (UTC+8), whatever the server's timezone.
  const endOfDayPH = due.getTime() + 24 * 3600_000 - 8 * 3600_000 - 1;
  return endOfDayPH < Date.now();
}
