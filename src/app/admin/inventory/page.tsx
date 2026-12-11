import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  PageTitle,
  Panel,
  KpiCard,
  EmptyState,
  btn,
  inputCls,
  selectCls,
  th,
  td,
} from "@/components/ui";
import { BoxIcon, CheckIcon, TruckIcon, AlertIcon } from "@/components/icons";
import ConfirmButton from "@/components/ConfirmButton";
import SubmitButton from "@/components/SubmitButton";
import { addEquipment, updateEquipment, deleteEquipment } from "../actions";

const CATEGORY_LABELS: Record<string, string> = {
  MUSICAL: "Musical",
  TECHNICAL: "Technical / Media",
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  AVAILABLE: { label: "Available", cls: "bg-emerald-100 text-emerald-700" },
  OUT: { label: "Out on loan", cls: "bg-cyan-100 text-cyan-700" },
  MAINTENANCE: { label: "Maintenance", cls: "bg-amber-100 text-amber-700" },
};

const CONDITIONS = ["Good", "Fair", "Poor"];

export const instant = false;

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  await requireAdmin();
  const { status = "", category = "" } = await searchParams;

  const all = await prisma.equipment.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
    include: { _count: { select: { requestItems: true } } },
  });
  const items = all.filter(
    (i) => (!status || i.status === status) && (!category || i.category === category)
  );

  const count = (s: string) => all.filter((i) => i.status === s).length;
  const filterHref = (s: string) => (s ? `/admin/inventory?status=${s}#inventory` : "/admin/inventory#inventory");

  return (
    <div>
      <PageTitle
        title="Equipment Inventory"
        subtitle="Gear the Worship Ministry lends out. Items typed on a request with the same name are linked automatically, so their status updates on release and return."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <KpiCard label="Registered" value={all.length} href={filterHref("")} icon={<BoxIcon className="h-5 w-5" />} />
        <KpiCard
          label="Available"
          value={count("AVAILABLE")}
          href={filterHref("AVAILABLE")}
          icon={<CheckIcon className="h-5 w-5" />}
          tone="success"
        />
        <KpiCard
          label="Out on loan"
          value={count("OUT")}
          href={filterHref("OUT")}
          icon={<TruckIcon className="h-5 w-5" />}
          tone={count("OUT") ? "brand" : "neutral"}
        />
        <KpiCard
          label="Maintenance"
          value={count("MAINTENANCE")}
          href={filterHref("MAINTENANCE")}
          icon={<AlertIcon className="h-5 w-5" />}
          tone={count("MAINTENANCE") ? "warn" : "neutral"}
        />
      </div>

      <div className="mb-6" id="add">
        <Panel title="Add equipment">
          <form action={addEquipment} className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_2fr_auto] lg:items-end">
            <label className="text-xs font-medium text-zinc-600">
              Item name <span className="text-red-500">*</span>
              <input
                name="name"
                required
                placeholder="e.g. Yamaha PSR Keyboard"
                className={`${inputCls} mt-1`}
              />
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Category
              <select name="category" defaultValue="TECHNICAL" className={`${selectCls} mt-1 w-full`}>
                <option value="MUSICAL">Musical</option>
                <option value="TECHNICAL">Technical / Media</option>
              </select>
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Condition
              <select name="condition" defaultValue="Good" className={`${selectCls} mt-1 w-full`}>
                {CONDITIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Notes
              <input name="notes" placeholder="Serial no., brand, storage location…" className={`${inputCls} mt-1`} />
            </label>
            <SubmitButton className={`${btn.success} min-h-10`} pendingLabel="Adding…">
              + Add item
            </SubmitButton>
          </form>
        </Panel>
      </div>

      <Panel
        id="inventory"
        title={status ? `${STATUS_META[status]?.label ?? "Filtered"} equipment` : "All equipment"}
        badge={items.length}
      >
        <form className="flex flex-wrap items-center gap-2 border-b border-zinc-100 px-4 py-3" action="/admin/inventory">
          <select name="category" defaultValue={category} aria-label="Category" className={`${selectCls} min-h-10 text-xs`}>
            <option value="">All categories</option>
            <option value="MUSICAL">Musical</option>
            <option value="TECHNICAL">Technical / Media</option>
          </select>
          <select name="status" defaultValue={status} aria-label="Status" className={`${selectCls} min-h-10 text-xs`}>
            <option value="">Any status</option>
            <option value="AVAILABLE">Available</option>
            <option value="OUT">Out on loan</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>
          <button type="submit" className={`${btn.secondary} min-h-10`}>
            Filter
          </button>
        </form>

        {items.length === 0 ? (
          <EmptyState
            icon={<BoxIcon className="h-6 w-6" />}
            title={all.length ? "No items match this filter" : "No equipment registered yet"}
            text={all.length ? undefined : "Add your first item above."}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Item</th>
                    <th className={`${th} hidden md:table-cell`}>Category</th>
                    <th className={th}>Status</th>
                    <th className={`${th} hidden text-right sm:table-cell`}>Times borrowed</th>
                    <th className={th}>Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {items.map((item) => {
                    const st = STATUS_META[item.status] ?? STATUS_META.AVAILABLE;
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-zinc-50">
                        <td className={td}>
                          <p
                            className="max-w-[16rem] truncate font-medium text-zinc-900"
                            title={item.name}
                          >
                            {item.name}
                          </p>
                          {item.notes && (
                            <p className="max-w-xs truncate text-xs text-zinc-500" title={item.notes}>
                              {item.notes}
                            </p>
                          )}
                        </td>
                        <td className={`${td} hidden text-zinc-600 md:table-cell`}>
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </td>
                        <td className={td}>
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}
                          >
                            {st.label}
                          </span>
                          <p className="mt-0.5 text-xs text-zinc-500">Condition: {item.condition}</p>
                        </td>
                        <td
                          className={`${td} hidden text-right tabular-nums text-zinc-600 sm:table-cell`}
                        >
                          {item._count.requestItems}
                        </td>
                        <td className={td}>
                          <div className="flex flex-wrap items-center gap-2">
                            <form
                              action={updateEquipment}
                              className="flex flex-wrap items-center gap-1.5"
                            >
                              <input type="hidden" name="id" value={item.id} />
                              <select
                                name="condition"
                                defaultValue={item.condition}
                                aria-label={`Condition of ${item.name}`}
                                className={`${selectCls} min-h-10 px-2 text-xs`}
                              >
                                {CONDITIONS.map((c) => (
                                  <option key={c}>{c}</option>
                                ))}
                              </select>
                              <select
                                name="status"
                                defaultValue={item.status}
                                aria-label={`Status of ${item.name}`}
                                className={`${selectCls} min-h-10 px-2 text-xs`}
                              >
                                <option value="AVAILABLE">Available</option>
                                <option value="OUT">Out</option>
                                <option value="MAINTENANCE">Maintenance</option>
                              </select>
                              <SubmitButton
                                className={`${btn.primary} ${btn.sm} min-h-10`}
                                pendingLabel="…"
                              >
                                Save
                              </SubmitButton>
                            </form>
                            <form action={deleteEquipment}>
                              <input type="hidden" name="id" value={item.id} />
                              <ConfirmButton
                                message={
                                  item._count.requestItems > 0
                                    ? `"${item.name}" appears on past requests, so it will be marked as Maintenance instead of deleted. Continue?`
                                    : `Delete "${item.name}" from the inventory?`
                                }
                                title={`Delete ${item.name}`}
                                pendingLabel="…"
                                className="flex h-10 w-10 items-center justify-center rounded-md text-sm text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                              >
                                ✕
                              </ConfirmButton>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-400 md:hidden print:hidden">
              Scroll sideways to see every column →
            </p>
          </>
        )}
      </Panel>
    </div>
  );
}
