import { listGoals } from "@/features/goals/service";
import { GoalsPageView } from "@/features/goals/components/goals-page-view";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const payload = await listGoals();
  return <GoalsPageView initialData={payload} />;
}
