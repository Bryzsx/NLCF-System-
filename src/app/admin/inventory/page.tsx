import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Panel, StatCard, greeting } from "@/components/ui";
import {
  addEquipment,
  updateEquipment,
  deleteEquipment,
} from "../actions";

const CATEGORY_LABELS: Record<string, string> = {
  MUSICAL: "Musical",
  TECHNICAL: "Technical",
};

const STATUS_META: Record<string, { label: string; cls: string }> = {
  AVAILABLE: { label: "Available", cls: "bg-emerald-100 text-emerald-700" },
  OUT: { label: "Out on loan", cls: "bg-cyan-100 text-cyan-700" },
  MAINTENANCE: { label: "Maintenance", cls: "bg-amber-100 text-amber-700" },
};

const CONDITIONS = ["Good", "Fair", "Poor"];

export const instant = false;

export default async function InventoryPage() {
  const admin = await requireAdmin();

  const items = await prisma.equipment.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const available = items.filter((i) => i.status === "AVAILABLE").length;
  const out = items.filter((i) => i.status === "OUT").length;
  const maintenance = items.filter((i) => i.status === "MAINTENANCE").length;

  return (
    <div>
      <PageTitle
        title="Equipment Inventory"
        subtitle={greeting(admin.name?.split(" ")[0] ?? "Admin")}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Available"
          href="#inventory"
          cta="View items"
          items={[
            { text: `${available} item(s) ready to borrow` },
            { text: `${out} item(s) out on loan`, warn: out > 0 },
          ]}
        />
        <StatCard
          title="Maintenance"
          href="#inventory"
          cta="View items"
          items={[
            { text: `${maintenance} item(s) under maintenance`, warn: maintenance > 0 },
            { text: `${items.length} total registered` },
          ]}
        />
        <StatCard
          title="Add Item"
          href="#add"
          cta="Add equipment"
          items={[
            { text: "Register new gear" },
            { text: "Musical or technical category" },
          ]}
        />
      </div>

      {/* Add form */}
      <div className="mb-6" id="add">
        <Panel title="Add equipment">
          <form action={addEquipment} className="flex flex-wrap items-end gap-3 p-4">
            <label className="text-xs font-medium text-zinc-600">
              Item name *
              <input
                name="name"
                required
                placeholder="e.g. Yamaha Keyboard / HDMI Cable"
                className="mt-1 block w-56 rounded border border-zinc-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Category
              <select
                name="category"
                defaultValue="TECHNICAL"
                className="mt-1 block rounded border border-zinc-300 px-3 py-2 text-sm"
              >
                <option value="MUSICAL">Musical</option>
                <option value="TECHNICAL">Technical</option>
              </select>
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Condition
              <select
                name="condition"
                defaultValue="Good"
                className="mt-1 block rounded border border-zinc-300 px-3 py-2 text-sm"
              >
                {CONDITIONS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-zinc-600">
              Notes
              <input
                name="notes"
                placeholder="Serial no., brand, location…"
                className="mt-1 block w-48 rounded border border-zinc-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              className="rounded bg-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              + Add Item
            </button>
          </form>
        </Panel>
      </div>

      {/* Inventory table */}
      <Panel id="inventory" title="All Equipment" badge={`${items.length} items`}>
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-zinc-500">
            No equipment registered yet — add your first item above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Condition</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Notes</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {items.map((item) => {
                  const st = STATUS_META[item.status] ?? STATUS_META.AVAILABLE;
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-2.5 font-medium text-zinc-900">
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-zinc-600">
                        {CATEGORY_LABELS[item.category] ?? item.category}
                      </td>
                      <td className="px-4 py-2.5 text-zinc-600">
                        {item.condition}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-2.5 text-zinc-500">
                        {item.notes ?? "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          <form action={updateEquipment} className="flex items-center gap-1.5">
                            <input type="hidden" name="id" value={item.id} />
                            <select
                              name="condition"
                              defaultValue={item.condition}
                              className="rounded border border-zinc-300 px-1.5 py-1 text-xs"
                            >
                              {CONDITIONS.map((c) => (
                                <option key={c}>{c}</option>
                              ))}
                            </select>
                            <select
                              name="status"
                              defaultValue={item.status}
                              className="rounded border border-zinc-300 px-1.5 py-1 text-xs"
                            >
                              <option value="AVAILABLE">Available</option>
                              <option value="OUT">Out</option>
                              <option value="MAINTENANCE">Maintenance</option>
                            </select>
                            <button
                              type="submit"
                              className="rounded bg-brand px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                            >
                              Save
                            </button>
                          </form>
                          <form action={deleteEquipment}>
                            <input type="hidden" name="id" value={item.id} />
                            <button
                              type="submit"
                              className="rounded bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-200"
                              title={
                                "Delete item"
                              }
                            >
                              ✕
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
