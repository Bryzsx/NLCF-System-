import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Alert } from "@/components/ui";
import RequestForm from "./RequestForm";

export const instant = false;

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
        <div className="mb-6">
          <Alert tone="danger" title="Please check the form">
            {error === "dates"
              ? "The end date can't be before the date of use."
              : "Fill in all required fields and add at least one equipment item."}
          </Alert>
        </div>
      )}

      <RequestForm defaultMinistry={user.name ?? undefined} inventory={inventory} />
    </div>
  );
}
