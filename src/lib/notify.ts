import { prisma } from "@/lib/prisma";
import { sendNotification, setVapidDetails } from "web-push";

// ─── Notifications ───────────────────────────────────────────────
// In-app bell rows + best-effort web push to the user's browsers.

export type NotificationType =
  | "APPROVAL_NEEDED"
  | "APPROVED"
  | "REJECTED"
  | "RELEASED"
  | "RETURNED"
  | "CANCELLED"
  | "OVERDUE"
  | "DUE_SOON";

type NotifyInput = {
  userIds: string[];
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
};

/** Create in-app notifications and push them to the recipients' browsers. */
export async function notify({ userIds, type, title, body, link }: NotifyInput) {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (ids.length === 0) return;

  try {
    await prisma.notification.createMany({
      data: ids.map((userId) => ({
        userId,
        type,
        title,
        body: body ?? null,
        link: link ?? null,
      })),
    });
  } catch (err) {
    console.error("[notify] failed to store notifications", err);
  }

  await sendPush(ids, title, body, link);
}

async function sendPush(
  userIds: string[],
  title: string,
  body?: string,
  link?: string
) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return; // push not configured yet

  try {
    setVapidDetails(
      process.env.VAPID_SUBJECT ?? "mailto:admin@nlcfchurch.com",
      publicKey,
      privateKey
    );

    const subs = await prisma.pushSubscription.findMany({
      where: { userId: { in: userIds } },
    });
    if (subs.length === 0) return;

    const payload = JSON.stringify({
      title,
      body: body ?? "",
      link: link ?? "/dashboard",
    });

    await Promise.all(
      subs.map(async (s) => {
        try {
          await sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload
          );
        } catch (err) {
          const status = (err as { statusCode?: number })?.statusCode;
          if (status === 404 || status === 410) {
            // Subscription expired — drop it silently
            await prisma.pushSubscription
              .delete({ where: { id: s.id } })
              .catch(() => {});
          } else {
            console.error("[notify] push send failed", status ?? err);
          }
        }
      })
    );
  } catch (err) {
    console.error("[notify] push setup failed", err);
  }
}

/**
 * User ids of admins who may approve the given workflow step.
 * Mirrors canApprove(): the titled leader, or any admin when nobody
 * holds the required title yet.
 */
export async function approversFor(status: string): Promise<string[]> {
  if (status !== "PENDING_MUSIC_APPROVAL" && status !== "PENDING_DIRECTOR_APPROVAL") {
    return [];
  }
  const needs = status === "PENDING_MUSIC_APPROVAL" ? "MUSIC_LEADER" : "WORSHIP_DIRECTOR";
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, leaderTitle: true },
  });
  const holder = admins.find((a) => a.leaderTitle === needs);
  if (holder) return [holder.id];
  return admins.map((a) => a.id);
}

/** True when an OVERDUE/DUE_SOON notification for this request was already sent. */
export async function alreadyNotified(
  userId: string,
  type: NotificationType,
  link: string
): Promise<boolean> {
  const existing = await prisma.notification.findFirst({
    where: { userId, type, link },
    select: { id: true },
  });
  return !!existing;
}
