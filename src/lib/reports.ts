import { prisma } from "@/lib/prisma";

/** Parse ?from=YYYY-MM-DD&to=YYYY-MM-DD; defaults to Jan 1 – Dec 31 of the current year. */
export function parseRange(from?: string, to?: string) {
  const year = new Date().getFullYear();
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const fromStr = valid(from) ?? `${year}-01-01`;
  const toStr = valid(to) ?? `${year}-12-31`;
  const start = new Date(`${fromStr}T00:00:00`);
  const end = new Date(`${toStr}T23:59:59.999`);
  return { fromStr, toStr, start, end };
}

/** All requests whose date of use falls within the range. */
export function loadRequests(start: Date, end: Date) {
  return prisma.borrowRequest.findMany({
    where: { dateFrom: { gte: start, lte: end } },
    include: {
      submittedBy: { select: { name: true, email: true } },
      equipmentItems: true,
      custodyLogs: true,
    },
    orderBy: { dateFrom: "asc" },
  });
}

export type ReportRequest = Awaited<ReturnType<typeof loadRequests>>[number];

/** Count occurrences, sorted descending. */
export function tally<T>(rows: T[], key: (r: T) => string, weight: (r: T) => number = () => 1) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + weight(r));
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** RFC 4180 CSV cell escaping (also neutralises spreadsheet formula injection). */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
