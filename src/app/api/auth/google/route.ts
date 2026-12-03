import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  buildGoogleAuthUrl,
  getAppBaseUrl,
  isGoogleOAuthConfigured,
} from "@/features/auth/google";
import {
  computeS256Challenge,
  generateCodeVerifier,
  generateOpaqueToken,
} from "@/shared/security/crypto";

export const dynamic = "force-dynamic";

const OAUTH_TEMP_COOKIE = "outlay_oauth_tx";

export async function GET(req: NextRequest) {
  const baseUrl = getAppBaseUrl(req);
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", baseUrl));
  }

  // Ensure the PKCE/state cookie is always written on the canonical host matching redirect_uri
  const reqHost = (req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host)
    .split(",")[0]
    .trim()
    .toLowerCase();
  const canonicalUrl = new URL(baseUrl);
  if (reqHost && canonicalUrl.host.toLowerCase() !== reqHost) {
    const hop = new URL(req.nextUrl.pathname + req.nextUrl.search, baseUrl);
    return NextResponse.redirect(hop);
  }

  const nextParam = req.nextUrl.searchParams.get("next") ?? "/";
  const safeNext =
    nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const state = generateOpaqueToken(24);
  const nonce = generateOpaqueToken(24);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = computeS256Challenge(codeVerifier);

  const payload = JSON.stringify({
    state,
    nonce,
    codeVerifier,
    next: safeNext,
  });

  const store = await cookies();
  store.set(OAUTH_TEMP_COOKIE, payload, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 600,
  });

  const authUrl = buildGoogleAuthUrl({
    req,
    state,
    codeChallenge,
    nonce,
  });

  return NextResponse.redirect(authUrl);
}
