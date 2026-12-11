"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createRequest } from "../actions";
import { inputCls, selectCls, btn } from "@/components/styles";

type Row = {
  category: string;
  qty: number;
  itemName: string;
  conditionRelease: string;
};

export type InventoryOption = { name: string; category: string; status: string };

const EMPTY_ROW: Row = { category: "TECHNICAL", qty: 1, itemName: "", conditionRelease: "Good" };

const STATUS_NOTE: Record<string, string> = {
  OUT: "currently out on loan",
  MAINTENANCE: "under maintenance",
};

export default function RequestForm({
  defaultMinistry,
  inventory,
}: {
  defaultMinistry?: string;
  inventory: InventoryOption[];
}) {
  const [rows, setRows] = useState<Row[]>([{ ...EMPTY_ROW }]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /** Client-side date-range check — mirrors the server's `?error=dates` guard. */
  const dateRangeError = !!dateTo && !!dateFrom && dateTo < dateFrom;

  const byName = new Map(inventory.map((i) => [i.name.trim().toLowerCase(), i]));

  const update = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  /** Picking a known inventory item also sets its category. */
  const setName = (i: number, itemName: string) => {
    const match = byName.get(itemName.trim().toLowerCase());
    update(i, match ? { itemName, category: match.category } : { itemName });
  };

  const addRow = (category: string) => setRows((prev) => [...prev, { ...EMPTY_ROW, category }]);
  const removeRow = (i: number) => setRows((prev) => prev.filter((_, idx) => idx !== i));

  const filled = rows.filter((r) => r.itemName.trim());

  const renderRow = ({ r, i }: { r: Row; i: number }) => {
    const inv = byName.get(r.itemName.trim().toLowerCase());
    const note = inv ? STATUS_NOTE[inv.status] : undefined;
    return (
      <div key={i}>
        <div className="grid grid-cols-[64px_1fr_40px] items-center gap-2 sm:grid-cols-[64px_1fr_120px_40px]">
          <input
            type="number"
            min={1}
            value={r.qty}
            aria-label="Quantity"
            onChange={(e) => update(i, { qty: Math.max(1, parseInt(e.target.value, 10) || 1) })}
            className={`${inputCls} px-2 text-center`}
          />
          <input
            type="text"
            value={r.itemName}
            list="inventory-items"
            aria-label="Equipment name"
            placeholder={r.category === "MUSICAL" ? 'e.g. "Keyboard", "Guitar Amp"' : 'e.g. "Instrument Cable", "Tripod"'}
            onChange={(e) => setName(i, e.target.value)}
            className={inputCls}
          />
          <select
            value={r.conditionRelease}
            aria-label="Condition on release"
            title="Condition on release"
            onChange={(e) => update(i, { conditionRelease: e.target.value })}
            className={`${selectCls} col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto`}
          >
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Poor">Poor</option>
          </select>
          <span className="col-start-1 row-start-2 self-center text-xs text-zinc-500 sm:hidden">
            Condition
          </span>
          <button
            type="button"
            onClick={() => removeRow(i)}
            aria-label={`Remove ${r.itemName || "row"}`}
            className="col-start-3 row-start-1 rounded-md px-2 py-1.5 text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 sm:col-start-auto sm:row-start-auto"
          >
            ✕
          </button>
        </div>
        {note && (
          <p className="ml-1 mt-1 text-xs text-amber-700 sm:ml-[72px]">
            ⚠ This item is {note} — the custodian will confirm availability.
          </p>
        )}
      </div>
    );
  };

  return (
    <form action={createRequest} className="space-y-6">
      <datalist id="inventory-items">
        {inventory.map((i) => (
          <option key={i.name} value={i.name}>
            {STATUS_NOTE[i.status] ? `(${STATUS_NOTE[i.status]})` : ""}
          </option>
        ))}
      </datalist>

      <Section
        step={1}
        title="Activity details"
        hint="What the equipment is for, and when and where it will be used. Fields marked * are required."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Activity" required>
            <input name="activity" required placeholder="e.g. NLCF San Vicente Church Anniversary" className={inputCls} />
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
          <Field label="Date of use" required>
            <input
              name="dateFrom"
              type="date"
              required
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={inputCls}
            />
          </Field>
          <Field
            label="Until (for multi-day use)"
            controlId="date-to"
            hint={dateRangeError ? undefined : "Leave blank for a single-day borrow."}
            error={
              dateRangeError
                ? "The “Until” date can't be earlier than the “Date of use”."
                : undefined
            }
          >
            <input
              name="dateTo"
              type="date"
              min={dateFrom || undefined}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-invalid={dateRangeError || undefined}
              aria-describedby={dateRangeError ? "date-to-error" : "date-to-hint"}
              className={inputCls}
            />
          </Field>
          <Field label="Setup time">
            <input name="setupTime" type="time" className={inputCls} />
          </Field>
          <Field label="Service time">
            <input name="serviceTime" type="time" className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Venue" required>
              <input name="venue" required placeholder="e.g. San Vicente Old Barangay Hall" className={inputCls} />
            </Field>
          </div>
        </div>
      </Section>

      <Section
        step={2}
        title="Equipment to borrow"
        hint={
          inventory.length
            ? "Start typing to pick from the ministry's inventory, or type any item."
            : "List each item with its quantity and current condition."
        }
      >
        {(["MUSICAL", "TECHNICAL"] as const).map((cat) => {
          const list = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.category === cat);
          return (
            <div key={cat} className="mt-2 first:mt-0">
              <div className="mb-2 flex items-center justify-between border-b border-zinc-100 pb-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {cat === "MUSICAL" ? "Musical Instruments" : "Technical and Media Equipment"}
                </h3>
                <button
                  type="button"
                  onClick={() => addRow(cat)}
                  className="rounded-md px-2 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  + Add {cat === "MUSICAL" ? "instrument" : "item"}
                </button>
              </div>
              <div className="mb-4 space-y-2">
                {list.length === 0 ? (
                  <p className="text-sm text-zinc-400">None.</p>
                ) : (
                  <>
                    <div className="hidden grid-cols-[64px_1fr_120px_40px] gap-2 text-[11px] font-medium uppercase tracking-wide text-zinc-400 sm:grid">
                      <span className="text-center">Qty</span>
                      <span>Item</span>
                      <span>Condition</span>
                      <span />
                    </div>
                    {list.map(renderRow)}
                  </>
                )}
              </div>
            </div>
          );
        })}

        {filled.map((r, idx) => (
          <input key={`hidden-${idx}`} type="hidden" name="equipment" value={JSON.stringify(r)} />
        ))}
      </Section>

      <div className="flex flex-col-reverse items-stretch gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <span
              aria-hidden
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white"
            >
              3
            </span>
            Step 3 — Sign the agreement
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            {dateRangeError ? (
              <span className="font-medium text-red-600">
                Fix the date range: “Until” can&apos;t be earlier than “Date of use”.
              </span>
            ) : filled.length === 0 ? (
              <span className="font-medium text-amber-700">
                Add at least one equipment item to continue.
              </span>
            ) : (
              <>
                <span className="font-semibold text-zinc-900">Next:</span> you&apos;ll read the terms
                and sign the agreement on screen.
              </>
            )}
          </p>
        </div>
        <CreateButton
          disabled={filled.length === 0 || dateRangeError}
          disabledReason={
            dateRangeError
              ? "Fix the date range first"
              : "Add at least one equipment item"
          }
        />
      </div>
    </form>
  );
}

function CreateButton({
  disabled,
  disabledReason,
}: {
  disabled: boolean;
  disabledReason?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      title={disabled ? disabledReason : undefined}
      className={`${btn.success} px-6! py-2.5!`}
    >
      {pending ? "Creating…" : "Create Request →"}
    </button>
  );
}

function Section({
  step,
  title,
  hint,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
          {step}
        </span>
        <div>
          <h2 className="font-semibold text-zinc-900">{title}</h2>
          {hint && <p className="text-sm text-zinc-500">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  required,
  controlId,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  controlId?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-zinc-600">
        {label}{" "}
        {required && (
          <>
            <span className="text-red-500" aria-hidden>
              *
            </span>
            <span className="sr-only">(required)</span>
          </>
        )}
      </span>
      {children}
      {error ? (
        <span
          id={controlId ? `${controlId}-error` : undefined}
          className="mt-1 block text-xs font-medium text-red-600"
        >
          {error}
        </span>
      ) : hint ? (
        <span
          id={controlId ? `${controlId}-hint` : undefined}
          className="mt-1 block text-xs text-zinc-400"
        >
          {hint}
        </span>
      ) : null}
    </label>
  );
}
