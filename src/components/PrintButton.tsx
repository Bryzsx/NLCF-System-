"use client";

/** Opens the browser print dialog — choose "Save as PDF" to export. */
export default function PrintButton({ label = "Print / Save as PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded bg-success px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
    >
      {label}
    </button>
  );
}
