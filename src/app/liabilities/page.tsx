import { requirePageAuth } from "@/features/auth/session";
import { LiabilitiesPageView } from "@/features/liabilities/components/liabilities-page-view";
import { listLiabilities } from "@/features/liabilities/service";

export const dynamic = "force-dynamic";

export default async function LiabilitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requirePageAuth("/liabilities");
  const params = await searchParams;
  const data = await listLiabilities(user.id);

  return (
    <LiabilitiesPageView
      initialLiabilities={data.liabilities}
      initialSummary={data.summary}
      initialOpenNew={params.new === "1"}
    />
  );
}
