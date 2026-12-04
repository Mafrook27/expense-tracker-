import type {
  EstateAccountStatus,
  EstateAmountStatus,
  EstateEntryKind,
} from "@/features/estate/types";

export const ACCOUNT_STATUS_META: Record<
  EstateAccountStatus,
  { label: string; className: string }
> = {
  RECOVERED: {
    label: "Recovered",
    className: "bg-[var(--accent)] text-[var(--accent-foreground)]",
  },
  IN_PROGRESS: {
    label: "In progress",
    className: "bg-blue-500/12 text-[#1E4D8C] dark:text-[#5A8FD6]",
  },
  PENDING: {
    label: "Pending",
    className: "bg-amber-500/15 text-[#953D00] dark:text-[#FCBB00]",
  },
  NOT_VERIFIED: {
    label: "Not verified",
    className: "bg-[var(--secondary)] text-[var(--muted-foreground)]",
  },
};

export const ACCOUNT_STATUS_OPTIONS = Object.keys(ACCOUNT_STATUS_META) as EstateAccountStatus[];

export const AMOUNT_STATUS_META: Record<EstateAmountStatus, { label: string; hint: string }> = {
  EXACT: { label: "Exact", hint: "Confirmed balance" },
  APPROX: { label: "Approx", hint: "Rough figure" },
  UNKNOWN: { label: "Not known", hint: "Balance not checked yet" },
};

export const AMOUNT_STATUS_OPTIONS = Object.keys(AMOUNT_STATUS_META) as EstateAmountStatus[];

export const ENTRY_KIND_META: Record<
  EstateEntryKind,
  { label: string; section: string; partyLabel: string; partyPlaceholder: string }
> = {
  WITHDRAWAL: {
    label: "Bank withdrawal",
    section: "Withdrawn from bank accounts",
    partyLabel: "Detail (optional)",
    partyPlaceholder: "e.g., Cash at branch",
  },
  LOAN_REPAID: {
    label: "Loan repaid to father",
    section: "Loans repaid to father",
    partyLabel: "Given by",
    partyPlaceholder: "Name of the person",
  },
  OTHER: {
    label: "Other amount",
    section: "Other amounts received",
    partyLabel: "Detail / given by",
    partyPlaceholder: "e.g., Credit, or a person's name",
  },
};

export const ENTRY_KIND_OPTIONS = Object.keys(ENTRY_KIND_META) as EstateEntryKind[];

export const HOLDER_SUGGESTIONS = ["Me", "Mother", "Sister"];

export function formatEstateDate(iso: string | null): string {
  if (!iso) return "Date not noted";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)] disabled:opacity-50";

export const labelClass = "block text-xs font-medium text-[var(--muted-foreground)]";

export function segmentClass(active: boolean) {
  return `rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
    active
      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
      : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
  }`;
}
