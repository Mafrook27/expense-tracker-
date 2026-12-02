import { AccountsPageView } from "@/features/accounts/components/accounts-page-view";
import { listAccounts } from "@/features/accounts/service";

export const dynamic = "force-dynamic";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const data = await listAccounts();

  return (
    <AccountsPageView
      initialAccounts={data.accounts}
      initialSummary={data.summary}
      initialOpenNew={params.new === "1"}
    />
  );
}
