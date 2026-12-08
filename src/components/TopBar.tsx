import Link from "next/link";
import { signOutAction } from "@/app/login/actions";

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

export default function TopBar({
  user,
  active,
}: {
  user: User;
  active: "dashboard" | "admin";
}) {
  const isAdmin = user.role === "ADMIN";

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              N
            </span>
            <span className="text-sm font-semibold text-zinc-900">
              NLCF Worship
            </span>
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link
              href="/dashboard"
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                active === "dashboard"
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              My Dashboard
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  active === "admin"
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-sm font-medium text-zinc-900">
              {user.name ?? "Member"}
            </p>
            <p className="text-xs text-zinc-500">
              {isAdmin
                ? LEADER_TITLES[user.leaderTitle ?? ""] ?? "Admin"
                : "Member"}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
