import { requirePageAuth } from "@/features/auth/session";
import { GoalsPageView } from "@/features/goals/components/goals-page-view";
import { listGoals } from "@/features/goals/service";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const { user } = await requirePageAuth("/goals");
  const payload = await listGoals(user.id);
  return <GoalsPageView initialData={payload} />;
}
