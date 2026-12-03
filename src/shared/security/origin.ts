import type { NextRequest } from "next/server";

export function assertSameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const candidate = originHeader || refererHeader;

  // Same-origin non-browser clients (e.g., server-side or test scripts without Origin)
  // are still protected by HttpOnly SameSite=Lax cookies and CSRF token-less origin check
  // when Origin/Referer IS provided by browsers.
  if (!candidate) {
    return true;
  }

  let candidateHost: string;
  try {
    candidateHost = new URL(candidate).host.toLowerCase();
  } catch {
    return false;
  }

  const allowedHosts = new Set<string>();
  const hostHeader = req.headers.get("host");
  if (hostHeader) allowedHosts.add(hostHeader.toLowerCase());

  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedHost) {
    for (const part of forwardedHost.split(",")) {
      const clean = part.trim().toLowerCase();
      if (clean) allowedHosts.add(clean);
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // Ignore malformed env var
    }
  }

  return allowedHosts.has(candidateHost);
}
