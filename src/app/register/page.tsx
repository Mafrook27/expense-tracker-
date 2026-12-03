import { redirect } from "next/navigation";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { isGoogleOAuthConfigured } from "@/features/auth/google";
import { getSession } from "@/features/auth/session";
import { isProductionApp } from "@/shared/db/client";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const safeNext =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";

  const ctx = await getSession();
  if (ctx?.status === "ACTIVE") {
    redirect(safeNext);
  }
  if (ctx?.status === "LOCKED") {
    redirect(`/unlock?next=${encodeURIComponent(safeNext)}`);
  }

  return (
    <AuthScreen
      mode="register"
      googleEnabled={isGoogleOAuthConfigured()}
      isDemoAvailable={!isProductionApp}
      nextPath={safeNext}
      oauthError={params.error}
    />
  );
}
