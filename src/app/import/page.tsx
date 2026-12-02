import { listAccounts } from "@/features/accounts/service";
import { listAssets } from "@/features/assets/service";
import { ImportPageView } from "@/features/import/components/import-page-view";

export const dynamic = "force-dynamic";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ accountId?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const [{ accounts }, { assets }] = await Promise.all([
    listAccounts(),
    listAssets(),
  ]);

  return (
    <ImportPageView
      accounts={accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        institution: a.institution,
        bankSlug: a.bankSlug,
        balance: a.balance,
        currency: a.currency,
      }))}
      existingAssets={assets.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        subType: a.subType,
      }))}
      initialAccountId={params.accountId}
      initialSection={params.tab === "assets" ? "assets" : "transactions"}
    />
  );
}
