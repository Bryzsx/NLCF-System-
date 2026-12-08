import Image from "next/image";
import { isGoogleConfigured, isDevLoginEnabled } from "@/auth";
import { signInWithGoogle, devLogin } from "@/app/login/actions";

/**
 * Full-screen sign-in page (used for both "/" and "/login").
 * Centered logo + title + card, matching the reference design.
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
    <div className="flex flex-1 items-center justify-center bg-zinc-100 px-6 py-16">
      <div className="w-full max-w-[380px]">
        {/* Logo + title */}
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src="/nlcf-logo.jpg"
            alt="NLCF logo"
            width={96}
            height={96}
            className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-md"
            priority
          />
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-800">
            NLCF Worship Ministry
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Equipment Borrowing System
          </p>
        </div>

        {/* Card */}
        <div className="rounded-lg bg-white px-8 py-7 shadow-sm">
          <p className="mb-5 text-center text-sm text-zinc-600">
            Sign in to start your session
          </p>

          {error && (
            <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">
              Sign-in failed. Please try again.
            </p>
          )}

          {isGoogleConfigured ? (
            <form action={signInWithGoogle}>
              <input type="hidden" name="callbackUrl" value={cb} />
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-3 rounded-md border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continue with Google
              </button>
            </form>
          ) : (
            <div className="text-center text-sm">
              <p className="rounded-md bg-amber-50 px-3 py-2 text-amber-800">
                Google sign-in is not configured yet.
              </p>
              {isDevLoginEnabled && (
                <>
                  <p className="mt-4 font-medium text-zinc-700">
                    Dev login <span className="text-xs font-normal text-zinc-400">(local testing only)</span>
                  </p>
                  <form action={devLogin} className="mt-3 space-y-3 text-left">
                    <input type="hidden" name="callbackUrl" value={cb} />
                    <div>
                      <input
                        name="email"
                        type="email"
                        required
                        placeholder="Email address"
                        className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <input
                        name="name"
                        type="text"
                        placeholder="Your name"
                        className="w-full rounded-md border border-zinc-300 px-3 py-2.5 text-sm placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
                    >
                      Sign In
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-400">
          New Life in Christ Fellowship, Inc. — Worship Ministry
        </p>
      </div>
    </div>
  );
}
