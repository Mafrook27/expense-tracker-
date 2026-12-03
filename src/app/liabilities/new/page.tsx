import { requirePageAuth } from "@/features/auth/session";
import { AddLiabilityWizard } from "@/features/liabilities/components/add-liability-wizard";

export const dynamic = "force-dynamic";

export default async function AddLiabilityPage() {
  await requirePageAuth("/liabilities/new");
  return <AddLiabilityWizard />;
}
