import type { Metadata } from "next";
import { EstatePageView } from "@/features/estate/components/estate-page-view";
import { requireEstatePageAccess } from "@/features/estate/guard";
import { getEstate } from "@/features/estate/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Father's assets",
  robots: { index: false, follow: false },
};

export default async function EstatePage() {
  const { user } = await requireEstatePageAccess();
  const payload = await getEstate(user.id);
  return <EstatePageView initialData={payload} />;
}
