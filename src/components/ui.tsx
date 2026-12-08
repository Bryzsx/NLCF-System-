import Link from "next/link";

export type StatItem = { text: string; warn?: boolean };

/** Centered page heading with greeting subtitle (reference style). */
export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6 text-center">
      <h1 className="text-2xl font-bold uppercase tracking-wide text-navy">
        {title}
      </h1>
      <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
    </div>
  );
}

/** Panel with dark header bar (and optional count badge). */
export function Panel({
  title,
  badge,
  id,
  children,
}: {
  title: string;
  badge?: string | number;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="overflow-hidden rounded border border-zinc-200 bg-white shadow-sm"
    >
      <header className="flex items-center justify-between bg-navy px-4 py-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-white">
          {title}
        </h2>
        {badge !== undefined && (
          <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold text-white">
            {badge}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}

/** Stat card: dark header + check-list body + green "Go to page" button. */
export function StatCard({
  title,
  items,
  href,
  cta = "Go to page",
}: {
  title: string;
  items: StatItem[];
  href: string;
  cta?: string;
}) {
  return (
    <Panel title={title}>
      <div className="min-h-[104px] space-y-2 p-4">
        {items.map((it, i) => (
          <p key={i} className="flex items-start gap-2 text-sm text-zinc-700">
            <span
              className={`mt-0.5 font-bold ${it.warn ? "text-amber-500" : "text-success"}`}
              aria-hidden
            >
              {it.warn ? "⚠" : "✓"}
            </span>
            <span>{it.text}</span>
          </p>
        ))}
      </div>
      <div className="px-4 pb-4">
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 rounded bg-success px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
        >
          {cta} <span aria-hidden>→</span>
        </Link>
      </div>
    </Panel>
  );
}

/** "Good morning/afternoon/evening" + full date, reference style. */
export function greeting(name: string) {
  const hour = new Date().getHours();
  const part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const date = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return `${part}, ${name} · ${date}`;
}
