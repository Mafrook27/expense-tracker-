import { listAccounts } from "@/features/accounts/service";
import { ImportPageView } from "@/features/import/components/import-page-view";

export const dynamic = "force-dynamic";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ accountId?: string }>;
}) {
  const params = await searchParams;
  const { accounts } = await listAccounts();
  return (
    <ImportPageView
      accounts={accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: a.balance,
        currency: a.currency,
      }))}
      initialAccountId={params.accountId}
    />
  );
}
