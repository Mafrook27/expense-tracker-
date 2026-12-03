import { requirePageAuth } from "@/features/auth/session";
import { MoneyInsightsPageView } from "@/features/money-insights/components/money-insights-page-view";
import { getMoneyInsights } from "@/features/money-insights/service";

export const dynamic = "force-dynamic";

export default async function MoneyInsightsPage() {
  const { user } = await requirePageAuth("/money/insights");
  const payload = await getMoneyInsights(user.id);
  return <MoneyInsightsPageView initialData={payload} />;
}
