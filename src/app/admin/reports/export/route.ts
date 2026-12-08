import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { parseRange, loadRequests, csvCell } from "@/lib/reports";
import { STATUS_META, RETURN_LABELS, isOverdue } from "@/lib/status";

/** CSV export of all requests in the selected period (admins only). */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return new Response("Forbidden", { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const { fromStr, toStr, start, end } = parseRange(
    sp.get("from") ?? undefined,
    sp.get("to") ?? undefined
  );
  const rows = await loadRequests(start, end);

  const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  const header = [
    "Reference",
    "Activity",
    "Ministry",
    "Borrower",
    "Email",
    "Date from",
    "Date to",
    "Venue",
    "Status",
    "Overdue",
    "Equipment",
    "Released",
    "Returned",
    "Return outcome",
    "Return remarks",
    "Rejection reason",
  ];

  const lines = rows.map((r) => {
    const rel = r.custodyLogs.find((l) => l.type === "RELEASE");
    const ret = r.custodyLogs.find((l) => l.type === "RETURN");
    return [
      r.reference,
      r.activity,
      r.ministry,
      r.submittedBy.name ?? "",
      r.submittedBy.email,
      day(r.dateFrom),
      day(r.dateTo),
      r.venue,
      STATUS_META[r.status]?.label ?? r.status,
      isOverdue(r) ? "Yes" : "",
      r.equipmentItems.map((i) => `${i.qty}x ${i.itemName}`).join("; "),
      rel ? `${rel.date ?? ""} ${rel.time ?? ""}`.trim() : "",
      ret ? `${ret.date ?? ""} ${ret.time ?? ""}`.trim() : "",
      ret?.status ? RETURN_LABELS[ret.status] ?? ret.status : "",
      ret?.remarks ?? "",
      r.rejectionReason ?? "",
    ]
      .map(csvCell)
      .join(",");
  });

  // BOM so Excel opens UTF-8 (e.g. "–", "ñ") correctly
  const csv = "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nlcf-borrowing-${fromStr}_to_${toStr}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
