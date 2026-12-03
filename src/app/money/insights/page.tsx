import { getMoneyInsights } from "@/features/money-insights/service";
import { MoneyInsightsPageView } from "@/features/money-insights/components/money-insights-page-view";

export const dynamic = "force-dynamic";

export default async function MoneyInsightsPage() {
  const payload = await getMoneyInsights();
  return <MoneyInsightsPageView initialData={payload} />;
}
