import { listAccounts } from "@/features/accounts/service";
import { requirePageAuth } from "@/features/auth/session";
import { AddTransactionPageView } from "@/features/transactions/components/add-transaction-page-view";
import type { TransactionType } from "@/shared/lib/format";

export const dynamic = "force-dynamic";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; accountId?: string }>;
}) {
  const { user } = await requirePageAuth("/transactions/new");
  const params = await searchParams;
  const { accounts } = await listAccounts(user.id);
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
