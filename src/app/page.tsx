import Link from "next/link";

const features = [
  {
    title: "Digital Borrowing Requests",
    desc: "Fill out the Equipment Borrowing & Accountability Agreement online — activity, venue, dates, and equipment list.",
  },
  {
    title: "E-Signatures & Approvals",
    desc: "Borrower, Music Ministry Leader, and Worship Director all sign in the system with a full audit trail.",
  },
  {
    title: "Release & Return Tracking",
    desc: "Custodians log every release and return with condition checks, so nothing gets lost.",
  },
  {
    title: "Borrower History",
    desc: "Track who borrowed what, what's still out, and any damage or missing items.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              N
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-zinc-900">
                NLCF Worship Ministry
              </p>
              <p className="text-xs text-zinc-500">
                Equipment Borrowing System
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex flex-1">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 py-20 text-center">
          <p className="mb-4 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            New Life in Christ Fellowship, Inc. — Mother Church
          </p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
            Equipment Borrowing &amp; Accountability,{" "}
            <span className="text-indigo-600">fully digital</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
            Request, approve, sign, release, and return Worship Ministry
            equipment — no more paper forms. Every signature and custody check
            is tracked.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/login"
              className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
            >
              Get Started
            </Link>
            <a
              href="#features"
              className="rounded-lg border border-zinc-300 bg-white px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50"
            >
              How it works
            </a>
          </div>

          {/* Features */}
          <div
            id="features"
            className="mt-16 grid w-full gap-6 text-left sm:grid-cols-2 lg:grid-cols-4"
          >
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-zinc-200 bg-white p-5"
              >
                <h3 className="text-sm font-semibold text-zinc-900">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-zinc-600">{f.desc}</p>
              </div>
            ))}
          </div>

          {/* Workflow */}
          <div className="mt-16 w-full rounded-2xl border border-zinc-200 bg-white p-8 text-left">
            <h2 className="text-center text-lg font-semibold text-zinc-900">
              The approval flow
            </h2>
            <ol className="mt-6 grid gap-4 text-sm text-zinc-700 sm:grid-cols-3 lg:grid-cols-6">
              {[
                "1. Submit request",
                "2. Borrower signs",
                "3. Music Leader approves",
                "4. Director approves",
                "5. Custodian releases",
                "6. Return & check",
              ].map((step) => (
                <li
                  key={step}
                  className="rounded-lg bg-zinc-50 px-3 py-3 text-center font-medium"
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6 text-center text-xs text-zinc-500">
        © 2026 New Life in Christ Fellowship, Inc. —
        Worship Ministry
      </footer>
    </div>
  );
}
