import { AllocationPageView } from "@/features/allocation/components/allocation-page-view";
import { getAllocationOverview } from "@/features/allocation/service";
import { requirePageAuth } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function AllocationPage() {
  const { user } = await requirePageAuth("/allocation");
  const data = await getAllocationOverview(user.id);
  return <AllocationPageView initialData={data} />;
}
