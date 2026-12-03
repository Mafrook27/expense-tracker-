import Link from "next/link";
import { WifiOff } from "lucide-react";
import { BrandLogo } from "@/shared/ui/brand-logo";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--background)] px-4 py-12">
      <div className="surface-clay w-full max-w-md rounded-2xl p-7 text-center">
        <div className="mb-4 flex justify-center">
          <BrandLogo size="md" />
        </div>
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--secondary)] text-[var(--muted-foreground)]">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl text-[var(--foreground)]">
          You are offline
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
          Your encrypted ledger lives securely on the server and isn&apos;t cached locally when offline to protect your financial privacy.
        </p>
        <div className="mt-5">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95"
          >
            Try Reconnecting
          </Link>
        </div>
      </div>
    </div>
  );
}
