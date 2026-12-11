import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Alert } from "@/components/ui";
import RequestForm from "./RequestForm";

export const instant = false;

/** Friendly copy for the `?error=` params the create action can redirect back with. */
const ERROR_COPY: Record<string, { title: string; body: string }> = {
  missing: {
    title: "Please check the form",
    body: "Fill in all the required fields (marked with *) and add at least one equipment item before creating the request.",
  },
  dates: {
    title: "Please check the dates",
    body: "The “Until” date can't be earlier than the “Date of use” — adjust the date range and try again.",
  },
};

export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { error } = await searchParams;
  const equipment = await prisma.equipment.findMany({
    select: { name: true, category: true, status: true },
    orderBy: { name: "asc" },
  });
  // One suggestion per name; if any copy is available, show it as available
  const byName = new Map<string, (typeof equipment)[number]>();
  for (const e of equipment) {
    const key = e.name.trim().toLowerCase();
    const prev = byName.get(key);
    if (!prev || (prev.status !== "AVAILABLE" && e.status === "AVAILABLE")) byName.set(key, e);
  }
  const inventory = [...byName.values()];

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle
        back={{ href: "/dashboard", label: "Dashboard" }}
        title="New Borrowing Request"
        subtitle="Equipment Borrowing and Accountability Agreement — approved by the Music Ministry Leader and the Worship Ministry Director."
      />

      {error && (
        <div id="form-error" className="mb-6 scroll-mt-28">
          <Alert
            tone="danger"
            title={ERROR_COPY[error]?.title ?? "Please check the form"}
          >
            {ERROR_COPY[error]?.body ??
              "Something needs your attention — review the form below and try again."}
          </Alert>
        </div>
      )}

      <RequestForm defaultMinistry={user.name ?? undefined} inventory={inventory} />
    </div>
  );
}
