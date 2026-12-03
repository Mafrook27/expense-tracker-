import { requirePageAuth } from "@/features/auth/session";
import { WealthInsightsPageView } from "@/features/snapshots/components/wealth-insights-page-view";
import { getPortfolioInsights } from "@/features/snapshots/service";

export const dynamic = "force-dynamic";

export default async function WealthInsightsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requirePageAuth("/wealth-insights");
  const params = await searchParams;
  const initialTab =
    params.tab === "snapshots" || params.view === "snapshots"
      ? "snapshots"
      : "investments";
  const initialOpenNew = params.new === "1";

  const data = await getPortfolioInsights(user.id);

  return (
    <WealthInsightsPageView
      initialData={data}
      initialTab={initialTab}
      initialOpenNew={initialOpenNew}
    />
  );
}
