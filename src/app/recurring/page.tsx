import { requirePageAuth } from "@/features/auth/session";
import { RecurringPageView } from "@/features/recurring/components/recurring-page-view";
import { listRecurringRules } from "@/features/recurring/service";

export const dynamic = "force-dynamic";

export default async function RecurringPage() {
  const { user } = await requirePageAuth("/recurring");
  const payload = await listRecurringRules(user.id);
  return <RecurringPageView initialData={payload} />;
}
