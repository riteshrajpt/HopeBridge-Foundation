import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-800">
        <HeartHandshake className="h-8 w-8" />
      </div>
      <h1 className="mt-6 text-4xl font-extrabold text-emerald-950 dark:text-emerald-50">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
        The campaign or page you requested could not be found or has been archived.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-2xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900"
        >
          Return Home
        </Link>
        <Link
          href="/causes"
          className="rounded-2xl border border-emerald-800/25 px-6 py-3 text-sm font-semibold text-emerald-900 dark:text-emerald-200"
        >
          Browse Causes
        </Link>
      </div>
    </div>
  );
}
