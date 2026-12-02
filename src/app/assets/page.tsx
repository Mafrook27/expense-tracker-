import { AssetsPageView } from "@/features/assets/components/assets-page-view";
import { listAssets } from "@/features/assets/service";

export const dynamic = "force-dynamic";

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initialCategory =
    typeof params.category === "string" && params.category.length > 0
      ? params.category
      : "ALL";
  const initialOpenNew = params.new === "1";

  const data = await listAssets();

  return (
    <AssetsPageView
      initialAssets={data.assets}
      initialSummary={data.summary}
      initialCategory={initialCategory}
      initialOpenNew={initialOpenNew}
    />
  );
}
