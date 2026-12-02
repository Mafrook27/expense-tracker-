import { listAccounts } from "@/features/accounts/service";
import { AddTransactionPageView } from "@/features/transactions/components/add-transaction-page-view";
import type { TransactionType } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; accountId?: string }>;
}) {
  const params = await searchParams;
  const { accounts } = await listAccounts();
  const initialType: TransactionType =
    params.type === "INCOME" ? "INCOME" : "EXPENSE";

  return (
    <AddTransactionPageView
      accounts={accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: a.balance,
        currency: a.currency,
      }))}
      initialType={initialType}
      initialAccountId={params.accountId}
    />
  );
}
