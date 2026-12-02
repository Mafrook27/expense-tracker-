import { AllocationPageView } from "@/features/allocation/components/allocation-page-view";
import { getAllocationOverview } from "@/features/allocation/service";

export const dynamic = "force-dynamic";

export default async function AllocationPage() {
  const data = await getAllocationOverview();
  return <AllocationPageView initialData={data} />;
}
