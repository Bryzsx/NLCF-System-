"use client";

import { useState } from "react";
import { createRequest } from "../actions";

type Row = {
  category: string;
  qty: number;
  itemName: string;
  conditionRelease: string;
};

const EMPTY_ROW: Row = {
  category: "TECHNICAL",
  qty: 1,
  itemName: "",
  conditionRelease: "Good",
};

export default function RequestForm({ defaultMinistry }: { defaultMinistry?: string }) {
  const [rows, setRows] = useState<Row[]>([{ ...EMPTY_ROW }]);

  const update = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const addRow = (category: string) =>
    setRows((prev) => [...prev, { ...EMPTY_ROW, category }]);

  const removeRow = (i: number) =>
    setRows((prev) => prev.filter((_, idx) => idx !== i));

  const grouped = {
    MUSICAL: rows.map((r, i) => ({ r, i })).filter(({ r }) => r.category === "MUSICAL"),
    TECHNICAL: rows.map((r, i) => ({ r, i })).filter(({ r }) => r.category === "TECHNICAL"),
  };

  const renderRow = ({ r, i }: { r: Row; i: number }) => (
    <div
      key={i}
      className="grid grid-cols-[60px_1fr_110px_130px_40px] items-center gap-2"
    >
      <input
        type="number"
        min={1}
        value={r.qty}
        onChange={(e) => update(i, { qty: parseInt(e.target.value, 10) || 1 })}
        className="rounded-lg border border-zinc-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      />
      <input
        type="text"
        value={r.itemName}
        placeholder='e.g. "Instrument Cable", "Tripod"'
        onChange={(e) => update(i, { itemName: e.target.value })}
        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      />
      <select
        value={r.conditionRelease}
        onChange={(e) => update(i, { conditionRelease: e.target.value })}
        className="rounded-lg border border-zinc-300 px-2 py-2 text-sm focus:border-indigo-500 focus:outline-none"
      >
        <option>Good</option>
        <option>Fair</option>
        <option>Poor</option>
      </select>
      <span className="text-xs text-zinc-400">on release</span>
      <button
        type="button"
        onClick={() => removeRow(i)}
        aria-label="Remove row"
        className="rounded-lg px-2 py-1 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        ✕
      </button>
    </div>
  );

  return (
    <form action={createRequest} className="space-y-6">
      {/* Request details */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-zinc-900">Request Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Activity" required>
            <input
              name="activity"
              required
              placeholder="e.g. NLCF San Vicente Church Anniversary"
              className={inputCls}
            />
          </Field>
          <Field label="Requesting Ministry / Group" required>
            <input
              name="ministry"
              required
              defaultValue={defaultMinistry}
              placeholder="e.g. Multimedia Ministry - Christina"
              className={inputCls}
            />
          </Field>
          <Field label="Date of Use" required>
            <input name="dateFrom" type="date" required className={inputCls} />
          </Field>
          <Field label="Date of Use (end, optional)">
            <input name="dateTo" type="date" className={inputCls} />
          </Field>
          <Field label="Setup Time">
            <input name="setupTime" type="time" className={inputCls} />
          </Field>
          <Field label="Service Time">
            <input name="serviceTime" type="time" className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Venue" required>
              <input
                name="venue"
                required
                placeholder="e.g. San Vicente Old Barangay Hall"
                className={inputCls}
              />
            </Field>
          </div>
        </div>
      </section>

      {/* Equipment */}
      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900">
            Equipment to be Borrowed
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addRow("MUSICAL")}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
            >
              + Musical
            </button>
            <button
              type="button"
              onClick={() => addRow("TECHNICAL")}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
            >
              + Technical
            </button>
          </div>
        </div>

        {(["MUSICAL", "TECHNICAL"] as const).map((cat) => (
          <div key={cat} className="mt-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {cat === "MUSICAL" ? "Musical Instruments" : "Technical and Media Equipment"}
            </h3>
            <div className="space-y-2">
              {grouped[cat].length === 0 ? (
                <p className="text-sm text-zinc-400">No items — use the + buttons above.</p>
              ) : (
                grouped[cat].map(renderRow)
              )}
            </div>
          </div>
        ))}

        {/* Hidden serialized rows for the server action */}
        {rows
          .filter((r) => r.itemName.trim())
          .map((r, idx) => (
            <input
              key={`hidden-${idx}`}
              type="hidden"
              name="equipment"
              value={JSON.stringify(r)}
            />
          ))}

        {rows.filter((r) => r.itemName.trim()).length === 0 && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Add at least one equipment item before submitting.
          </p>
        )}
      </section>

      <div className="flex items-center justify-end gap-3">
        <p className="text-xs text-zinc-500">
          You will sign the agreement on the next step.
        </p>
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
        >
          Create Request →
        </button>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-zinc-600">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}
