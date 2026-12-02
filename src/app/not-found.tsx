import Link from "next/link";
import { HiOutlineArrowLeft } from "react-icons/hi2";
import { BRAND } from "@/shared/config/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="surface-clay w-full max-w-md rounded-2xl p-7 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--terracotta)]">
          404 · {BRAND.name}
        </p>
        <h1 className="mt-2 font-display text-3xl text-[var(--foreground)]">
          Page not found
        </h1>
        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
          This ledger route does not exist or may have moved.
        </p>
        <div className="mt-5 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
          >
            <HiOutlineArrowLeft className="h-3.5 w-3.5" />
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
