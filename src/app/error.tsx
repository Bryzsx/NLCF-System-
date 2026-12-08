"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-red-600">Something went wrong</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-dark">We couldn&apos;t load this page</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Please try again. If it keeps happening, tell the Worship Ministry admin
          {error.digest ? ` (error code ${error.digest})` : ""}.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
