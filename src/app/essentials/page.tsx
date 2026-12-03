import { requirePageAuth } from "@/features/auth/session";
import { EssentialsPageView } from "@/features/essentials/components/essentials-page-view";
import { getEssentialsHealth } from "@/features/essentials/service";

export const dynamic = "force-dynamic";

export default async function EssentialsPage() {
  const { user } = await requirePageAuth("/essentials");
  const data = await getEssentialsHealth(user.id);
  return <EssentialsPageView initialData={data} />;
}
