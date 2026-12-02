import { EssentialsPageView } from "@/features/essentials/components/essentials-page-view";
import { getEssentialsHealth } from "@/features/essentials/service";

export const dynamic = "force-dynamic";

export default async function EssentialsPage() {
  const data = await getEssentialsHealth();
  return <EssentialsPageView initialData={data} />;
}
