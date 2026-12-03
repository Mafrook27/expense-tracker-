import { redirect } from "next/navigation";
import { PinUnlockView } from "@/features/auth/components/pin-unlock-view";
import { getSession } from "@/features/auth/session";

export const dynamic = "force-dynamic";

export default async function UnlockPage({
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
  if (ctx.status === "ACTIVE") {
    redirect(safeNext);
  }

  return (
    <PinUnlockView
      userName={ctx.user.name}
      userEmail={ctx.user.email}
      pinLength={ctx.user.pinLength}
      nextPath={safeNext}
    />
  );
}
