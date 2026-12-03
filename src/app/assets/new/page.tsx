import { AddAssetWizard } from "@/features/assets/components/add-asset-wizard";
import { requirePageAuth } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function AddAssetPage() {
  await requirePageAuth("/assets/new");
  return <AddAssetWizard />;
}
