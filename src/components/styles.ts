// Shared Tailwind class strings — dependency-free so Client Components can import them.

// ─── Buttons (class strings, usable on <button>, <Link>, <a>) ────

const btnBase =
  "inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

export const btn = {
  primary: `${btnBase} bg-brand px-4 py-2 text-sm text-white shadow-sm hover:bg-brand-dark`,
  success: `${btnBase} bg-success px-4 py-2 text-sm text-white shadow-sm hover:bg-success-dark`,
  danger: `${btnBase} bg-red-600 px-4 py-2 text-sm text-white shadow-sm hover:bg-red-700`,
  secondary: `${btnBase} border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-700 shadow-sm hover:bg-zinc-50`,
  ghost: `${btnBase} px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900`,
  sm: "px-2.5! py-1! text-xs!",
};

export const inputCls =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm placeholder:text-zinc-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export const selectCls =
  "rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 shadow-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
