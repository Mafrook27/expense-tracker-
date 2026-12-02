import { notFound } from "next/navigation";
import { AccountDetailView } from "@/features/accounts/components/account-detail-view";
import { getAccountDetail } from "@/features/accounts/service";

export const dynamic = "force-dynamic";

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getAccountDetail(id);
  if (!detail) notFound();
  return <AccountDetailView initialDetail={detail} />;
}
