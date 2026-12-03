import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  exchangeAndVerifyGoogleCode,
  getAppBaseUrl,
} from "@/features/auth/google";
import { upsertGoogleUser } from "@/features/auth/service";
import { createSession } from "@/features/auth/session";

export const dynamic = "force-dynamic";

const OAUTH_TEMP_COOKIE = "outlay_oauth_tx";

export async function GET(req: NextRequest) {
  const baseUrl = getAppBaseUrl(req);
  const store = await cookies();
  const rawTx = store.get(OAUTH_TEMP_COOKIE)?.value;

  store.set(OAUTH_TEMP_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 0,
  });

  const errorParam = req.nextUrl.searchParams.get("error");
  if (errorParam) {
    return NextResponse.redirect(new URL("/login?error=google_cancelled", baseUrl));
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || !rawTx) {
    return NextResponse.redirect(new URL("/login?error=google_state_invalid", baseUrl));
  }

  let parsedTx: {
    state: string;
    nonce: string;
    codeVerifier: string;
    next: string;
  };
  try {
    parsedTx = JSON.parse(rawTx);
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_state_invalid", baseUrl));
  }

  if (parsedTx.state !== state || !parsedTx.codeVerifier || !parsedTx.nonce) {
    return NextResponse.redirect(new URL("/login?error=google_state_mismatch", baseUrl));
  }

  try {
    const profile = await exchangeAndVerifyGoogleCode({
      req,
      code,
      codeVerifier: parsedTx.codeVerifier,
      expectedNonce: parsedTx.nonce,
    });

    const userResult = await upsertGoogleUser(profile);
    await createSession({
      userId: userResult.userId,
      authMethod: "google",
      req,
      pinVerified: true,
    });

    const safeNext =
      parsedTx.next &&
      parsedTx.next.startsWith("/") &&
      !parsedTx.next.startsWith("//")
        ? parsedTx.next
        : "/";

    // Encourage optional quick-unlock PIN setup after a brand-new Google sign-up
    if (userResult.isNewUser && !userResult.hasPin) {
      return NextResponse.redirect(
        new URL(`/setup-pin?next=${encodeURIComponent(safeNext)}`, baseUrl)
      );
    }

    return NextResponse.redirect(new URL(safeNext, baseUrl));
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return NextResponse.redirect(new URL("/login?error=google_verify_failed", baseUrl));
  }
}
