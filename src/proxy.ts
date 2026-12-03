import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/unlock",
  "/setup-pin",
  "/offline",
  "/manifest.json",
  "/sw.js",
  "/favicon.ico",
];

function isPublicPath(pathname: string): boolean {
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/lottie/") ||
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/banks"
  ) {
    return true;
  }
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // API routes enforce strict DB-backed session & PIN checks in requireApiAuth().
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const hasSessionCookie = Boolean(request.cookies.get("outlay_session")?.value);
  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    const fullNext = `${pathname}${search}`;
    if (fullNext && fullNext !== "/") {
      loginUrl.searchParams.set("next", fullNext);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
