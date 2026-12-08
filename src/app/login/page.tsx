// Auth-dependent pages render at request time (Next 16 blocking route)
export const instant = false;
import { isGoogleConfigured, isDevLoginEnabled } from "@/auth";
import { signInWithGoogle, devLogin } from "./actions";
import Link from "next/link";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">
            N
          </span>
          <h1 className="mt-4 text-xl font-semibold text-zinc-900">
            NLCF Worship Ministry
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Equipment Borrowing &amp; Accountability System
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              Sign-in failed. Please try again.
            </p>
          )}

          {isGoogleConfigured ? (
            <form action={signInWithGoogle}>
              <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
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
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
                Google sign-in is not configured yet.
              </p>
              {isDevLoginEnabled && (
                <>
                  <p className="mt-3 font-medium text-zinc-700">
                    Dev login (local testing only)
                  </p>
                  <form action={devLogin} className="mt-3 space-y-3 text-left">
                    <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
                    <div>
                      <label className="block text-xs font-medium text-zinc-600">
                        Email
                      </label>
                      <input
                        name="email"
                        type="email"
                        required
                        placeholder="you@gmail.com"
                        className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600">
                        Name
                      </label>
                      <input
                        name="name"
                        type="text"
                        placeholder="Your name"
                        className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
                    >
                      Sign in (dev)
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500">
          <Link href="/" className="hover:text-zinc-700">
            ← Back to home
          </Link>
        </p>
      </div>
    </div>
  );
}
