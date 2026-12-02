import { DashboardPageView } from "@/features/dashboard/components/dashboard-page-view";
import { getDashboardSummary } from "@/features/dashboard/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getDashboardSummary();
  return <DashboardPageView initialData={initialData} />;
}
