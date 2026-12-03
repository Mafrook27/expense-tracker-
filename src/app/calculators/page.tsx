import { requirePageAuth } from "@/features/auth/session";
import { CalculatorsPageView } from "@/features/calculators/components/calculators-page-view";

export const dynamic = "force-dynamic";

export default async function CalculatorsPage() {
  await requirePageAuth("/calculators");
  return <CalculatorsPageView />;
}
