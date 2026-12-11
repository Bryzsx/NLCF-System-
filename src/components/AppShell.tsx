import Image from "next/image";
import { signOutAction } from "@/app/login/actions";
import { prisma } from "@/lib/prisma";
import { canApprove } from "@/lib/status";
import NavLink from "./NavLink";
import {
  HomeIcon,
  PlusIcon,
  ShieldIcon,
  UsersIcon,
  BoxIcon,
  HistoryIcon,
  ChartIcon,
  LogoutIcon,
} from "./icons";
import NotificationBell from "./NotificationBell";

type User = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  leaderTitle: string | null;
};

export const LEADER_TITLES: Record<string, string> = {
  MUSIC_LEADER: "Music Ministry Leader",
  WORSHIP_DIRECTOR: "Worship Ministry Director",
  MEDIA_LEADER: "Media Ministry Leader",
  TREASURER: "Treasurer",
};

/** Number of requests waiting on this admin's approval signature. */
export async function approvalsWaitingFor(user: User) {
  const [music, director] = await Promise.all([
    canApprove(user, "PENDING_MUSIC_APPROVAL"),
    canApprove(user, "PENDING_DIRECTOR_APPROVAL"),
  ]);
  const statuses = [
    ...(music ? ["PENDING_MUSIC_APPROVAL"] : []),
    ...(director ? ["PENDING_DIRECTOR_APPROVAL"] : []),
  ];
  if (statuses.length === 0) return 0;
  return prisma.borrowRequest.count({ where: { status: { in: statuses } } });
}

/**
 * App layout: blue top bar, left sidebar nav (horizontal on mobile),
 * content area, footer. AdminLTE-style.
 */
export default async function AppShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const isAdmin = user.role === "ADMIN";
  const displayName = user.name ?? user.email ?? "Member";
  const roleLabel = isAdmin ? LEADER_TITLES[user.leaderTitle ?? ""] ?? "Admin" : "Member";

  const [toSign, toApprove, notifications, unreadCount] = await Promise.all([
    prisma.borrowRequest.count({
      where: { submittedById: user.id, status: "PENDING_BORROWER_SIGNATURE" },
    }),
    isAdmin ? approvalsWaitingFor(user) : Promise.resolve(0),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        link: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  const date = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });

  const mainNav = (
    <>
      <NavLink href="/dashboard" label="Dashboard" icon={<HomeIcon />} count={toSign} />
      <NavLink href="/dashboard/requests/new" label="New Request" icon={<PlusIcon />} />
    </>
  );

  const adminNav = isAdmin && (
    <>
      <NavLink href="/admin" label="Control Panel" icon={<ShieldIcon />} count={toApprove} />
      <NavLink href="/admin/inventory" label="Equipment" icon={<BoxIcon />} />
      <NavLink href="/admin/borrowers" label="Borrower History" icon={<HistoryIcon />} />
      <NavLink href="/admin/reports" label="Reports" icon={<ChartIcon />} />
      <NavLink href="/admin/users" label="Users & Roles" icon={<UsersIcon />} />
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ── Top bar ─────────────────────────────────────── */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between bg-brand px-4 text-white shadow print:hidden">
        <div className="flex items-center gap-3">
          <Image
            src="/nlcf-logo.jpg"
            alt="NLCF logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-full object-cover ring-2 ring-white/70"
          />
          <p className="text-sm font-bold tracking-wide sm:text-base">
            NLCF{" "}
            <span className="hidden font-normal text-white/85 sm:inline">
              | Worship Ministry
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-white/90 md:inline">{date}</span>
          <NotificationBell
            items={notifications.map((n) => ({
              ...n,
              readAt: n.readAt?.toISOString() ?? null,
              createdAt: n.createdAt.toISOString(),
            }))}
            unread={unreadCount}
            vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}
          />
          <span
            title={`${displayName} · ${roleLabel}`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold"
          >
            {displayName.charAt(0).toUpperCase()}
          </span>
          <form action={signOutAction} className="lg:hidden">
            <button
              type="submit"
              aria-label="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15"
            >
              <LogoutIcon className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Sidebar ───────────────────────────────────── */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex print:hidden!">
          <div className="flex flex-col items-center border-b border-zinc-100 px-4 py-5">
            <Image
              src="/nlcf-logo.jpg"
              alt=""
              width={64}
              height={64}
              className="h-16 w-16 rounded-full object-cover"
            />
            <p className="mt-2.5 max-w-full truncate text-sm font-semibold text-zinc-900">
              {displayName}
            </p>
            <p className="text-xs text-zinc-500">{roleLabel}</p>
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Main">
            <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Main
            </p>
            {mainNav}
            {isAdmin && (
              <>
                <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Administration
                </p>
                {adminNav}
              </>
            )}
          </nav>

          <form action={signOutAction} className="border-t border-zinc-100 p-3">
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-zinc-600 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <LogoutIcon /> Sign out
            </button>
          </form>
        </aside>

        {/* ── Content ───────────────────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile nav */}
          <nav
            aria-label="Main"
            className="sticky top-14 z-20 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-zinc-200 bg-white px-2 py-1.5 [scrollbar-width:none] lg:hidden print:hidden"
          >
            {mainNav}
            {adminNav}
          </nav>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 print:p-0">
            {children}
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-1 border-t border-zinc-200 bg-white px-6 py-3 text-xs text-zinc-500 print:hidden">
            <span className="font-medium text-zinc-600">
              New Life in Christ Fellowship, Inc. · Worship Ministry
            </span>
            <span>Equipment Borrowing &amp; Accountability System</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
