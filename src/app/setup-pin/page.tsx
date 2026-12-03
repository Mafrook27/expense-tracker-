import { redirect } from "next/navigation";
import { PinSetupView } from "@/features/auth/components/pin-setup-view";
import { getSession } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function SetupPinPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const safeNext =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";

  const ctx = await getSession();
  if (!ctx) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  if (ctx.status === "LOCKED") {
    redirect(`/unlock?next=${encodeURIComponent(safeNext)}`);
  }

  return <PinSetupView userName={ctx.user.name} nextPath={safeNext} />;
}
