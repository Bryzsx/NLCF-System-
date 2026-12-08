"use client";

import { useFormStatus } from "react-dom";

/** Submit button that asks for confirmation and shows a pending state. */
export default function ConfirmButton({
  message,
  className,
  children,
  pendingLabel = "Working…",
  title,
}: {
  message: string;
  className: string;
  children: React.ReactNode;
  pendingLabel?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      title={title}
      aria-label={title}
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
