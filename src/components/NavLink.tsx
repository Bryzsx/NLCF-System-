"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar / mobile nav link with active highlighting. */
export default function NavLink({
  href,
  label,
  icon,
  className = "",
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const base = href.split("#")[0];
  const active =
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === base ||
        (base !== "/admin" && pathname.startsWith(`${base}/`));

  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? "bg-brand text-white"
          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
      } ${className}`}
    >
      {icon}
      {label}
    </Link>
  );
}
