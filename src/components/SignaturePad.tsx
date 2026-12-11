"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/**
 * Draw-to-sign pad wrapped around its own server-action form.
 * Captures the canvas as a PNG data URL into <input name="image">
 * right before submit; blocks submit if nothing was drawn.
 */
export default function SignaturePad({
  action,
  submitLabel = "Sign & Submit",
  children,
  height = 170,
  disabled = false,
}: {
  action: (formData: FormData) => Promise<void>;
  submitLabel?: string;
  children?: React.ReactNode;
  height?: number;
  disabled?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const hasDrawn = useRef(false);
  const [canClear, setCanClear] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#18181b";
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    // Keep drawing even if the pointer slips off the pad (mouse or finger)
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture unsupported — the leave handler still stops the stroke */
    }
    drawing.current = true;
    hasDrawn.current = true;
    setCanClear(true);
    setError(false);
    const { x, y } = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const end = () => {
    drawing.current = false;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn.current = false;
    setCanClear(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const canvas = canvasRef.current;
    if (!hasDrawn.current || !canvas) {
      e.preventDefault();
      setError(true);
      return;
    }
    if (inputRef.current) {
      inputRef.current.value = canvas.toDataURL("image/png");
    }
  };

  return (
    <form action={action} onSubmit={handleSubmit} className="space-y-3">
      {children}
      <canvas
        ref={canvasRef}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
        style={{ height }}
        aria-label="Signature drawing area"
        className="block w-full cursor-crosshair touch-none select-none rounded-md border-2 border-dashed border-zinc-300 bg-white bg-[linear-gradient(to_bottom,transparent_calc(100%-36px),#d4d4d8_calc(100%-36px),#d4d4d8_calc(100%-35px),transparent_calc(100%-35px))]"
      />
      <input type="hidden" ref={inputRef} name="image" />
      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          Please draw your signature first.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-zinc-500">
          Sign above the line with your mouse or finger
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={clear}
            disabled={!canClear}
            className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40"
          >
            Clear
          </button>
          <SubmitSig label={submitLabel} disabled={disabled} />
        </div>
      </div>
    </form>
  );
}

function SubmitSig({ label, disabled }: { label: string; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
    >
      {pending ? "Submitting…" : label}
    </button>
  );
}
