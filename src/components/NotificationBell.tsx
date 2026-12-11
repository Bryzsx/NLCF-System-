"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/notifications/actions";
import { BellIcon, BellOffIcon, CheckCircleIcon } from "./icons";

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

const TYPE_DOT: Record<string, string> = {
  APPROVAL_NEEDED: "bg-blue-500",
  APPROVED: "bg-emerald-500",
  REJECTED: "bg-red-500",
  RELEASED: "bg-cyan-500",
  RETURNED: "bg-emerald-500",
  CANCELLED: "bg-zinc-400",
  OVERDUE: "bg-red-500",
  DUE_SOON: "bg-amber-500",
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(raw);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

const subscribeNoop = () => () => {};
const detectPushSupport = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

/**
 * Top-bar notification bell: unread badge, dropdown list,
 * and a toggle to enable/disable browser push notifications.
 */
export default function NotificationBell({
  items,
  unread,
  vapidKey,
}: {
  items: NotificationItem[];
  unread: number;
  vapidKey: string;
}) {
  const [open, setOpen] = useState(false);
  const [pushOn, setPushOn] = useState(false);
  const pushSupported = useSyncExternalStore(
    subscribeNoop,
    detectPushSupport,
    () => false
  );
  const [busy, startTransition] = useTransition();
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);

  // Current subscription state (once a service worker exists)
  useEffect(() => {
    if (!pushSupported) return;
    let cancelled = false;
    navigator.serviceWorker.ready
      .then(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        if (!cancelled) setPushOn(!!sub);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pushSupported]);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function togglePush() {
    if (!pushSupported || !vapidKey) return;
    try {
      if (pushOn) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await fetch("/api/push", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: sub.endpoint }),
          });
          await sub.unsubscribe();
        }
        setPushOn(false);
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") return;
        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });
        const json = sub.toJSON();
        const res = await fetch("/api/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: json.endpoint,
            keys: json.keys,
          }),
        });
        if (!res.ok) {
          await sub.unsubscribe();
          return;
        }
        setPushOn(true);
      }
    } catch (err) {
      console.error("push toggle failed", err);
    }
  }

  function openItem(n: NotificationItem) {
    if (busy) return;
    startTransition(async () => {
      await markNotificationRead(n.id);
      setOpen(false);
      if (n.link) router.push(n.link);
      router.refresh();
    });
  }

  function markAll() {
    startTransition(async () => {
      await markAllNotificationsRead();
      router.refresh();
    });
  }

  return (
    <div ref={wrapRef} className="relative shrink-0 print:hidden">
      <button
        type="button"
        aria-label={
          unread > 0 ? `Notifications (${unread} unread)` : "Notifications"
        }
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <BellIcon className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-brand">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-4 py-2.5">
            <p className="text-sm font-semibold text-zinc-800">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                disabled={busy}
                className="flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-dark disabled:opacity-50"
              >
                <CheckCircleIcon className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-zinc-500">
                You&apos;re all caught up 🎉
              </li>
            )}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={`flex w-full items-start gap-3 border-b border-zinc-50 px-4 py-3 text-left transition-colors hover:bg-zinc-50 ${
                    n.readAt ? "opacity-70" : "bg-blue-50/40"
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      TYPE_DOT[n.type] ?? "bg-zinc-400"
                    } ${n.readAt ? "invisible" : ""}`}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-zinc-900">
                      {n.title}
                    </span>
                    {n.body && (
                      <span className="mt-0.5 block line-clamp-2 text-xs text-zinc-500">
                        {n.body}
                      </span>
                    )}
                    <span className="mt-1 block text-[11px] text-zinc-400">
                      {timeAgo(n.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {pushSupported && vapidKey && (
            <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50 px-4 py-2.5">
              <span className="text-xs text-zinc-600">
                {pushOn
                  ? "Push notifications are on"
                  : "Get alerts even when the tab is closed"}
              </span>
              <button
                type="button"
                onClick={togglePush}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  pushOn
                    ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                    : "bg-brand text-white hover:bg-brand-dark"
                }`}
              >
                {pushOn ? (
                  <>
                    <BellOffIcon className="h-3.5 w-3.5" /> On
                  </>
                ) : (
                  <>
                    <BellIcon className="h-3.5 w-3.5" /> Enable
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
