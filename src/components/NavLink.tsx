"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar / mobile nav link with active highlighting and optional count badge. */
export default function NavLink({
  href,
  label,
  icon,
  count = 0,
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}) {
  const pathname = usePathname();
  // Exact match for section roots; prefix match for deeper pages
  const active =
    href === "/dashboard" || href === "/admin"
      ? pathname === href ||
        (href === "/dashboard" &&
          pathname.startsWith("/dashboard/requests/") &&
          pathname !== "/dashboard/requests/new")
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active ? "bg-brand text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
      }`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      {count > 0 && (
        <span
          className={`rounded-full px-1.5 py-px text-[11px] font-bold tabular-nums ${
            active ? "bg-white text-brand" : "bg-amber-500 text-white"
          }`}
        >
          {count}
        </span>
      )}
    </Link>
  );
}
