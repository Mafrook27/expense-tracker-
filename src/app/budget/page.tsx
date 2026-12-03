import { getBudgetsOverview } from "@/features/budgets/service";
import { BudgetsPageView } from "@/features/budgets/components/budgets-page-view";

export const dynamic = "force-dynamic";

export default async function BudgetPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const params = await searchParams;
  const payload = await getBudgetsOverview(params.month);
  return <BudgetsPageView initialData={payload} />;
}
