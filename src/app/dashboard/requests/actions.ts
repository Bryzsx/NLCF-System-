"use server";

import { prisma } from "@/lib/prisma";
import { requireUser, requireAdmin } from "@/lib/session";
import { canApprove, signerRoleFor, formatDate } from "@/lib/status";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

type EquipmentRow = {
  category: string;
  qty: string;
  itemName: string;
  conditionRelease: string;
};

async function nextReference(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.borrowRequest.count();
  return `NLCF-${year}-${String(count + 1).padStart(4, "0")}`;
}

function parseEquipment(formData: FormData): EquipmentRow[] {
  const raw = formData.getAll("equipment").map(String);
  return raw
    .map((r) => {
      try {
        return JSON.parse(r) as EquipmentRow;
      } catch {
        return null;
      }
    })
    .filter(
      (r): r is EquipmentRow =>
        !!r && typeof r.itemName === "string" && r.itemName.trim().length > 0
    );
}

/** Step 1 — create the request (status: awaiting borrower signature). */
export async function createRequest(formData: FormData) {
  const user = await requireUser();

  const activity = String(formData.get("activity") ?? "").trim();
  const ministry = String(formData.get("ministry") ?? "").trim();
  const dateFrom = String(formData.get("dateFrom") ?? "");
  const dateTo = String(formData.get("dateTo") ?? "");
  const setupTime = String(formData.get("setupTime") ?? "");
  const serviceTime = String(formData.get("serviceTime") ?? "");
  const venue = String(formData.get("venue") ?? "").trim();
  const equipment = parseEquipment(formData);

  if (!activity || !ministry || !dateFrom || !venue || equipment.length === 0) {
    redirect("/dashboard/requests/new?error=missing");
  }

  const reference = await nextReference();

  const request = await prisma.borrowRequest.create({
    data: {
      reference,
      activity,
      ministry,
      dateFrom: new Date(dateFrom),
      dateTo: dateTo ? new Date(dateTo) : null,
      setupTime: setupTime || null,
      serviceTime: serviceTime || null,
      venue,
      status: "PENDING_BORROWER_SIGNATURE",
      submittedById: user.id,
      equipmentItems: {
        create: equipment.map((e) => ({
          category: e.category === "MUSICAL" ? "MUSICAL" : "TECHNICAL",
          qty: Math.max(1, parseInt(e.qty, 10) || 1),
          itemName: e.itemName.trim(),
          conditionRelease:
            e.conditionRelease === "Fair" || e.conditionRelease === "Poor"
              ? e.conditionRelease
              : "Good",
        })),
      },
    },
  });

  revalidatePath("/dashboard");
  redirect(`/dashboard/requests/${request.id}`);
}

/** Step 2 — borrower draws signature → sent to Music Leader. */
export async function signAsBorrower(formData: FormData) {
  const user = await requireUser();

  const requestId = String(formData.get("requestId") ?? "");
  const image = String(formData.get("image") ?? "");

  const request = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
  });
  if (!request) redirect("/dashboard");
  if (request.submittedById !== user.id) redirect(`/dashboard/requests/${requestId}`);
  if (request.status !== "PENDING_BORROWER_SIGNATURE") redirect(`/dashboard/requests/${requestId}`);
  if (!image.startsWith("data:image/png;base64,")) {
    redirect(`/dashboard/requests/${requestId}?error=sign`);
  }

  await prisma.$transaction([
    prisma.signature.create({
      data: { requestId, userId: user.id, signerRole: "BORROWER", image },
    }),
    prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: "PENDING_MUSIC_APPROVAL" },
    }),
  ]);

  revalidatePath(`/dashboard/requests/${requestId}`);
  redirect(`/dashboard/requests/${requestId}`);
}

/** Approve at the Music Leader or Worship Director step. */
export async function approveRequest(formData: FormData) {
  const user = await requireUser();

  const requestId = String(formData.get("requestId") ?? "");
  const request = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
  });
  if (!request) redirect("/dashboard");

  const signerRole = signerRoleFor(request.status);
  if (!signerRole || !(await canApprove(user, request.status))) {
    redirect(`/dashboard/requests/${requestId}`);
  }

  const image = String(formData.get("image") ?? "");
  if (!image.startsWith("data:image/png;base64,")) {
    redirect(`/dashboard/requests/${requestId}?error=sign`);
  }

  const nextStatus =
    request.status === "PENDING_MUSIC_APPROVAL"
      ? "PENDING_DIRECTOR_APPROVAL"
      : "APPROVED";

  await prisma.$transaction([
    prisma.signature.create({
      data: { requestId, userId: user.id, signerRole, image },
    }),
    prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: nextStatus },
    }),
  ]);

  revalidatePath(`/dashboard/requests/${requestId}`);
  redirect(`/dashboard/requests/${requestId}`);
}

/** Reject at an approval step, with a reason. */
export async function rejectRequest(formData: FormData) {
  const user = await requireUser();

  const requestId = String(formData.get("requestId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  const request = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
  });
  if (!request) redirect("/dashboard");

  if (!(await canApprove(user, request.status))) {
    redirect(`/dashboard/requests/${requestId}`);
  }

  await prisma.borrowRequest.update({
    where: { id: requestId },
    data: {
      status: "REJECTED",
      rejectionReason: reason || "No reason provided",
    },
  });

  revalidatePath(`/dashboard/requests/${requestId}`);
  redirect(`/dashboard/requests/${requestId}`);
}

// ─── Phase 3: custody — release & return ─────────────────────────

/** Custodian releases equipment: APPROVED → RELEASED (+ custody log). */
export async function releaseEquipment(formData: FormData) {
  const user = await requireAdmin();

  const requestId = String(formData.get("requestId") ?? "");
  const date = String(formData.get("date") ?? "").trim();
  const time = String(formData.get("time") ?? "").trim();

  const request = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
  });
  if (!request) redirect("/admin");
  if (request.status !== "APPROVED") {
    redirect(`/dashboard/requests/${requestId}`);
  }

  await prisma.$transaction([
    prisma.custodyLog.create({
      data: {
        requestId,
        type: "RELEASE",
        actorId: user.id,
        actorName: user.name ?? user.email ?? "Custodian",
        date: date || formatDate(new Date()),
        time: time || null,
      },
    }),
    prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: "RELEASED" },
    }),
  ]);

  revalidatePath(`/dashboard/requests/${requestId}`);
  revalidatePath("/admin");
  redirect(`/dashboard/requests/${requestId}`);
}

const RETURN_STATUSES = ["COMPLETE_GOOD", "COMPLETE_ISSUES", "INCOMPLETE", "DAMAGED"];

/** Custodian checks equipment back in: RELEASED → RETURNED (+ custody log). */
export async function returnEquipment(formData: FormData) {
  const user = await requireAdmin();

  const requestId = String(formData.get("requestId") ?? "");
  const date = String(formData.get("date") ?? "").trim();
  const time = String(formData.get("time") ?? "").trim();
  const status = String(formData.get("returnStatus") ?? "COMPLETE_GOOD");
  const remarks = String(formData.get("remarks") ?? "").trim();

  const request = await prisma.borrowRequest.findUnique({
    where: { id: requestId },
    include: { equipmentItems: true },
  });
  if (!request) redirect("/admin");
  if (request.status !== "RELEASED") {
    redirect(`/dashboard/requests/${requestId}`);
  }

  const returnStatus = RETURN_STATUSES.includes(status) ? status : "COMPLETE_GOOD";

  // Per-item condition upon return (selects named return-<itemId>)
  const itemUpdates = request.equipmentItems.map((item) => {
    const value = String(formData.get(`return-${item.id}`) ?? "");
    const condition =
      value === "Fair" || value === "Poor" || value === "Damaged"
        ? value
        : item.conditionRelease;
    return prisma.requestEquipment.update({
      where: { id: item.id },
      data: { conditionReturn: condition },
    });
  });

  await prisma.$transaction([
    ...itemUpdates,
    prisma.custodyLog.create({
      data: {
        requestId,
        type: "RETURN",
        actorId: user.id,
        actorName: user.name ?? user.email ?? "Custodian",
        date: date || formatDate(new Date()),
        time: time || null,
        status: returnStatus,
        remarks: remarks || null,
      },
    }),
    prisma.borrowRequest.update({
      where: { id: requestId },
      data: { status: "RETURNED" },
    }),
  ]);

  revalidatePath(`/dashboard/requests/${requestId}`);
  revalidatePath("/admin");
  redirect(`/dashboard/requests/${requestId}`);
}
