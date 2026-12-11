import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify, alreadyNotified } from "@/lib/notify";
import { isOverdue, formatDate } from "@/lib/status";

/**
 * Daily check (Vercel cron — see vercel.json):
 *  - OVERDUE   → RELEASED requests past their use date
 *  - DUE_SOON  → RELEASED requests whose use date is today (PH time)
 * Each request notifies the borrower + admins once per type.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const [released, admins] = await Promise.all([
    prisma.borrowRequest.findMany({
      where: { status: "RELEASED" },
      select: {
        id: true,
        reference: true,
        activity: true,
        status: true,
        dateFrom: true,
        dateTo: true,
        submittedById: true,
      },
    }),
    prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { id: true },
    }),
  ]);

  const adminIds = admins.map((a) => a.id);
  let overdue = 0;
  let dueSoon = 0;

  for (const r of released) {
    const link = `/dashboard/requests/${r.id}`;
    const due = r.dateTo ?? r.dateFrom;

    if (isOverdue(r)) {
      if (await alreadyNotified(r.submittedById, "OVERDUE", link)) continue;
      await notify({
        userIds: [r.submittedById, ...adminIds],
        type: "OVERDUE",
        title: "Overdue: equipment not yet returned",
        body: `${r.reference} — ${r.activity} was due ${formatDate(due)}. Please coordinate the return.`,
        link,
      });
      overdue++;
    } else {
      // Due today in the Philippines (dates are UTC midnight of the calendar day)
      const startOfDueDayPH = due.getTime() - 8 * 3600_000;
      const endOfDueDayPH = startOfDueDayPH + 24 * 3600_000 - 1;
      const now = Date.now();
      if (now < startOfDueDayPH || now > endOfDueDayPH) continue;
      if (await alreadyNotified(r.submittedById, "DUE_SOON", link)) continue;
      await notify({
        userIds: [r.submittedById, ...adminIds],
        type: "DUE_SOON",
        title: "Equipment due today",
        body: `${r.reference} — ${r.activity} is due back today (${formatDate(due)}).`,
        link,
      });
      dueSoon++;
    }
  }

  return NextResponse.json({ ok: true, overdue, dueSoon });
}
