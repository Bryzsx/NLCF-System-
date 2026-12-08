import Image from "next/image";
import { isGoogleConfigured, isDevLoginEnabled } from "@/auth";
import { signInWithGoogle, devLogin } from "@/app/login/actions";
import SubmitButton from "./SubmitButton";
import { inputCls, btn } from "./ui";

/**
 * Full-screen sign-in page (used for both "/" and "/login").
 */
export default function LoginScreen({
  callbackUrl,
  error,
}: {
  callbackUrl?: string;
  error?: string;
}) {
  const cb = callbackUrl ?? "/dashboard";

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-navy-dark px-6 py-16">
      {/* Background: brand gradient + soft glow */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(43,122,181,0.55),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(40,167,69,0.18),transparent_55%)]"
      />

      <div className="relative w-full max-w-[400px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/nlcf-logo.jpg"
            alt="NLCF logo"
            width={96}
            height={96}
            className="h-24 w-24 rounded-full object-cover shadow-lg ring-4 ring-white/80"
            priority
          />
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-white">
            NLCF Worship Ministry
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Equipment Borrowing &amp; Accountability System
          </p>
        </div>

        <div className="rounded-xl bg-white px-7 py-7 shadow-2xl">
          <h2 className="text-center text-lg font-semibold text-zinc-900">Welcome</h2>
          <p className="mb-6 mt-0.5 text-center text-sm text-zinc-500">
            Sign in to request, approve and track ministry equipment.
          </p>

          {error && (
            <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              Sign-in failed. Please try again.
            </p>
          )}

          {isGoogleConfigured && (
            <form action={signInWithGoogle}>
              <input type="hidden" name="callbackUrl" value={cb} />
              <SubmitButton
                pendingLabel="Redirecting to Google…"
                className="flex w-full items-center justify-center gap-3 rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm transition-colors hover:bg-zinc-50 disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                Continue with Google
              </SubmitButton>
            </form>
          )}

          {!isGoogleConfigured && isDevLoginEnabled && (
            <form action={devLogin} className="space-y-3">
              <input type="hidden" name="callbackUrl" value={cb} />
              <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <span className="font-semibold">Local test mode.</span> Google sign-in isn&apos;t set
                up yet — sign in with any email.
              </p>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600">Email</span>
                <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-600">Name</span>
                <input name="name" type="text" autoComplete="name" placeholder="Juan Dela Cruz" className={inputCls} />
              </label>
              <SubmitButton pendingLabel="Signing in…" className={`${btn.primary} w-full py-2.5!`}>
                Sign In
              </SubmitButton>
            </form>
          )}

          {!isGoogleConfigured && !isDevLoginEnabled && (
            <p className="rounded-md bg-amber-50 px-3 py-2 text-center text-sm text-amber-800">
              Sign-in is not configured yet. Please contact the Worship Ministry.
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-white/50">
          New Life in Christ Fellowship, Inc. · Worship Ministry
        </p>
      </div>
    </div>
  );
}
