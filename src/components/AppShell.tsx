import Image from "next/image";
import { signOutAction } from "@/app/login/actions";
import NavLink from "./NavLink";

type User = {
  name: string | null;
  email: string | null;
  role: string;
  leaderTitle: string | null;
};

const LEADER_TITLES: Record<string, string> = {
  MUSIC_LEADER: "Music Ministry Leader",
  WORSHIP_DIRECTOR: "Worship Director",
  MEDIA_LEADER: "Media Ministry Leader",
  TREASURER: "Treasurer",
};

const HomeIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" />
  </svg>
);

const PlusIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
  </svg>
);

const ShieldIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3z" />
  </svg>
);

const UsersIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const BoxIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8 12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8" />
  </svg>
);

/**
 * App layout: blue top bar (logo + date), left sidebar nav, content, footer.
 * Reference: AdminLTE-style dashboard.
 */
export default function AppShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const isAdmin = user.role === "ADMIN";
  const firstName = user.name?.split(" ")[0] ?? "Member";
  const roleLabel = isAdmin
    ? LEADER_TITLES[user.leaderTitle ?? ""] ?? "Admin"
    : "Member";

  const date = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const mainNav = (
    <>
      <NavLink href="/dashboard" label="Dashboard" icon={HomeIcon} />
      <NavLink href="/dashboard/requests/new" label="New Request" icon={PlusIcon} />
    </>
  );

  const adminNav = isAdmin && (
    <>
      <NavLink href="/admin" label="Control Panel" icon={ShieldIcon} />
      <NavLink href="/admin#users" label="Users and Roles" icon={UsersIcon} />
      <NavLink href="/admin/inventory" label="Equipment Inventory" icon={BoxIcon} />
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ── Top bar ─────────────────────────────────────── */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between bg-brand px-4 text-white shadow">
        <div className="flex items-center gap-3">
          <Image
            src="/nlcf-logo.jpg"
            alt="NLCF logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-full object-cover ring-2 ring-white/70"
          />
          <p className="text-sm font-bold tracking-wide sm:text-base">
            NLCF <span className="font-normal text-white/85">| Worship Ministry</span>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-white/90 md:inline">{date}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold">
            {firstName.charAt(0).toUpperCase()}
          </span>
        </div>
      </header>

      <div className="flex flex-1">
        {/* ── Sidebar ───────────────────────────────────── */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
          <div className="flex flex-col items-center border-b border-zinc-100 px-4 py-5">
            <Image
              src="/nlcf-logo.jpg"
              alt="NLCF logo"
              width={64}
              height={64}
              className="h-16 w-16 rounded-full object-cover"
            />
            <p className="mt-2.5 text-sm font-semibold text-zinc-900">
              {user.name ?? "Member"}
            </p>
            <p className="text-xs text-zinc-500">{roleLabel}</p>
          </div>

          <nav className="flex-1 space-y-0.5 px-3 py-3">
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
              className="w-full rounded px-3 py-2 text-left text-sm font-medium text-zinc-600 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              ⎋ Sign out
            </button>
          </form>
        </aside>

        {/* ── Content ───────────────────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile nav */}
          <nav className="flex gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-2 py-1.5 lg:hidden">
            {mainNav}
            {adminNav}
          </nav>

          <main className="flex-1 px-4 py-6 sm:px-6">{children}</main>

          <footer className="flex flex-wrap items-center justify-between gap-1 border-t border-zinc-200 bg-white px-6 py-3 text-xs text-zinc-500">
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
