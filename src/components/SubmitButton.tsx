"use client";

import { useFormStatus } from "react-dom";

/** Submit button that disables itself while the form's server action runs. */
export default function SubmitButton({
  className,
  children,
  pendingLabel = "Saving…",
}: {
  className: string;
  children: React.ReactNode;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={className}>
      {pending ? pendingLabel : children}
    </button>
  );
}
