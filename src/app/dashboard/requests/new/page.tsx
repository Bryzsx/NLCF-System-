import Link from "next/link";
import { requireUser } from "@/lib/session";
import RequestForm from "./RequestForm";

export const instant = false;

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="text-sm text-zinc-500 hover:text-zinc-700"
        >
          ← Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">
          New Borrowing Request
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Equipment Borrowing and Accountability Agreement — fill out the form
          below.
        </p>
      </div>

      {error === "missing" && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          Please fill in all required fields and add at least one equipment item.
        </p>
      )}

      <RequestForm defaultMinistry={user.name ?? undefined} />
    </div>
  );
}
