import { listRecurringRules } from "@/features/recurring/service";
import { RecurringPageView } from "@/features/recurring/components/recurring-page-view";

export const dynamic = "force-dynamic";

export default async function RecurringPage() {
  const payload = await listRecurringRules();
  return <RecurringPageView initialData={payload} />;
}
