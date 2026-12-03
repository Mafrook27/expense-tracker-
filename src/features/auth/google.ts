import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextRequest } from "next/server";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function getAppBaseUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}

export function buildGoogleAuthUrl(params: {
  req: NextRequest;
  state: string;
  codeChallenge: string;
  nonce: string;
}): string {
  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = `${getAppBaseUrl(params.req)}/api/auth/google/callback`;

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.nonce);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

export async function exchangeAndVerifyGoogleCode(params: {
  req: NextRequest;
  code: string;
  codeVerifier: string;
  expectedNonce: string;
}): Promise<VerifiedGoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth is not configured");
  }

  const redirectUri = `${getAppBaseUrl(params.req)}/api/auth/google/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: params.codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error("Google token exchange failed");
  }

  const tokenData = (await tokenRes.json()) as { id_token?: string };
  if (!tokenData.id_token) {
    throw new Error("Missing Google ID token");
  }

  const { payload } = await jwtVerify(tokenData.id_token, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: clientId,
  });

  if (payload.nonce !== params.expectedNonce) {
    throw new Error("Google OIDC nonce mismatch");
  }
  if (payload.email_verified !== true || typeof payload.email !== "string") {
    throw new Error("Google account email is not verified");
  }
  if (typeof payload.sub !== "string" || !payload.sub) {
    throw new Error("Missing Google subject identifier");
  }

  const email = payload.email.trim().toLowerCase();
  const name =
    typeof payload.name === "string" && payload.name.trim()
      ? payload.name.trim().slice(0, 80)
      : email.split("@")[0] || "Outlay User";
  const picture =
    typeof payload.picture === "string" && payload.picture.startsWith("https://")
      ? payload.picture
      : null;

  return { sub: payload.sub, email, name, picture };
}
