import Link from "next/link";
import { STATUS_META } from "@/lib/status";
import { ArrowRightIcon } from "./icons";

export { btn, inputCls, selectCls } from "./styles";

// ─── Page header ─────────────────────────────────────────────────

export function PageTitle({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link
          href={back.href}
          className="mb-2 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-brand print:hidden"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-navy-dark">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>}
      </div>
    </div>
  );
}

/** Panel with dark header bar, optional badge and header actions. */
export function Panel({
  title,
  badge,
  id,
  actions,
  children,
}: {
  title: string;
  badge?: string | number;
  id?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-20 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm"
    >
      <header className="flex items-center justify-between gap-3 bg-navy px-4 py-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-white">{title}</h2>
        <div className="flex items-center gap-2">
          {actions}
          {badge !== undefined && (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
              {badge}
            </span>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

// ─── KPI card ────────────────────────────────────────────────────

const TONES = {
  brand: "bg-brand/10 text-brand",
  success: "bg-emerald-100 text-emerald-700",
  warn: "bg-amber-100 text-amber-700",
  danger: "bg-red-100 text-red-700",
  neutral: "bg-zinc-100 text-zinc-600",
} as const;

export function KpiCard({
  label,
  value,
  hint,
  href,
  icon,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  icon?: React.ReactNode;
  tone?: keyof typeof TONES;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-navy-dark">{value}</p>
        </div>
        {icon && (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
            {icon}
          </span>
        )}
      </div>
      {(hint || href) && (
        <p className="mt-2 flex items-center justify-between text-xs text-zinc-500">
          <span>{hint}</span>
          {href && (
            <ArrowRightIcon className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
          )}
        </p>
      )}
    </>
  );
  const cls =
    "group block rounded-lg border border-zinc-200 bg-white p-4 shadow-sm transition-shadow";
  return href ? (
    <Link href={href} className={`${cls} hover:border-brand/40 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// ─── Badges, alerts, empty states ────────────────────────────────

export function StatusBadge({ status, overdue }: { status: string; overdue?: boolean }) {
  const meta = STATUS_META[status] ?? { label: status, cls: "bg-zinc-100 text-zinc-700" };
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}
      >
        {meta.label}
      </span>
      {overdue && (
        <span className="inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
          ⚠ Overdue
        </span>
      )}
    </span>
  );
}

const ALERT = {
  info: "border-blue-200 bg-blue-50 text-blue-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warn: "border-amber-300 bg-amber-50 text-amber-900",
  danger: "border-red-200 bg-red-50 text-red-800",
} as const;

export function Alert({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: keyof typeof ALERT;
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${ALERT[tone]}`}
    >
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5 opacity-90" : ""}>{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {icon && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
          {icon}
        </span>
      )}
      <p className="text-sm font-semibold text-zinc-700">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-zinc-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Table header cell / body cell classes shared by all data tables. */
export const th =
  "px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500";
export const td = "px-4 py-3 align-middle";

/** "Good morning/afternoon/evening, Name" in Philippine time. */
export function greeting(name: string) {
  const hour = Number(
    new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" })
  );
  const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${name}`;
}
