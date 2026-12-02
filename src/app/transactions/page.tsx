import { LedgerPageView } from "@/features/transactions/components/ledger-page-view";
import { listTransactions } from "@/features/transactions/service";
import type { TransactionType } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const strParam = (k: string) => {
    const v = params[k];
    return typeof v === "string" && v.length > 0 ? v : "ALL";
  };

  const initialFilters = {
    type: strParam("type"),
    category: strParam("category"),
    month: strParam("month"),
    accountId: strParam("accountId"),
  };

  const newParam = typeof params.new === "string" ? params.new.toUpperCase() : null;
  const initialNewType: TransactionType | null =
    newParam === "EXPENSE" ||
    newParam === "INCOME" ||
    newParam === "INVESTMENT" ||
    newParam === "TRANSFER"
      ? newParam
      : null;

  const initial = await listTransactions(initialFilters);

  return (
    <LedgerPageView
      initialTransactions={initial.transactions}
      initialAccounts={initial.accounts}
      initialSummary={initial.summary}
      initialFilters={initialFilters}
      initialNewType={initialNewType}
    />
  );
}
