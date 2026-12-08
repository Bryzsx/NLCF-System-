"use client";

import { useEffect, useRef, useState } from "react";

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
        onPointerLeave={end}
        style={{ height }}
        className="w-full cursor-crosshair touch-none rounded-lg border border-zinc-300 bg-white"
      />
      <input type="hidden" ref={inputRef} name="image" />
      {error && (
        <p className="text-sm text-red-600">Please draw your signature first.</p>
      )}
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-500">
          Draw your signature above with your mouse or finger
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={clear}
            disabled={!canClear}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={disabled}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
