import { requirePageAuth } from "@/features/auth/session";
import { DashboardPageView } from "@/features/dashboard/components/dashboard-page-view";
import { getDashboardSummary } from "@/features/dashboard/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { user } = await requirePageAuth("/");
  const initialData = await getDashboardSummary(user.id);
  return <DashboardPageView initialData={initialData} />;
}
