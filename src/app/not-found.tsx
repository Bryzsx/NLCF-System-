import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="text-center">
        <Image src="/nlcf-logo.jpg" alt="" width={72} height={72} className="mx-auto h-18 w-18 rounded-full object-cover" />
        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-brand">404</p>
        <h1 className="mt-1 text-2xl font-bold text-navy-dark">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-500">
          The page or request you&apos;re looking for doesn&apos;t exist or was removed.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
