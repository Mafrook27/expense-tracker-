import { notFound } from "next/navigation";
import { AccountDetailView } from "@/features/accounts/components/account-detail-view";
import { getAccountDetail } from "@/features/accounts/service";
import { requirePageAuth } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requirePageAuth(`/accounts/${id}`);
  const detail = await getAccountDetail(user.id, id);
  if (!detail) notFound();
  return <AccountDetailView initialDetail={detail} />;
}
