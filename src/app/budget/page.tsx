import { requirePageAuth } from "@/features/auth/session";
import { BudgetsPageView } from "@/features/budgets/components/budgets-page-view";
import { getBudgetsOverview } from "@/features/budgets/service";

export const dynamic = "force-dynamic";

export default async function BudgetPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { user } = await requirePageAuth("/budget");
  const params = await searchParams;
  const payload = await getBudgetsOverview(user.id, params.month);
  return <BudgetsPageView initialData={payload} />;
}
