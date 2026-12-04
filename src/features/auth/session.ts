import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { db, ensureDbReady } from "@/shared/db/client";
import { oauthAccounts } from "@/shared/db/tables/oauth-accounts";
import { sessions } from "@/shared/db/tables/sessions";
import { users } from "@/shared/db/tables/users";
import { generateOpaqueToken, sha256Hex } from "@/shared/security/crypto";
import { canAccessEstate } from "@/features/estate/access";
import type { AuthContextResult, AuthUser } from "./types";

export const SESSION_COOKIE_NAME = "outlay_session";
const SESSION_TTL_DAYS = 30;
const LAST_ACTIVE_THROTTLE_MS = 60_000;

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: "UNAUTHENTICATED" | "PIN_LOCKED" | "FORBIDDEN" | "AUTH_FAILED"
  ) {
    super(message);
  }
}

export function handleAuthError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status }
    );
  }
  return null;
}

function cookieSecureFlag(): boolean {
  return process.env.NODE_ENV === "production";
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: cookieSecureFlag(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: cookieSecureFlag(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function createSession(params: {
  userId: string;
  authMethod: "password" | "google";
  req?: NextRequest;
  pinVerified?: boolean;
}) {
  await ensureDbReady();

  const token = generateOpaqueToken(32);
  const tokenHash = sha256Hex(token);
  const sessionId = `ses-${crypto.randomUUID().slice(0, 12)}`;
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAtDate = new Date(
    now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  const userAgent = params.req?.headers.get("user-agent")?.slice(0, 240) ?? null;
  const forwarded = params.req?.headers.get("x-forwarded-for");
  const ipAddress =
    forwarded?.split(",")[0]?.trim() ||
    params.req?.headers.get("x-real-ip")?.trim() ||
    null;

  await db.insert(sessions).values({
    id: sessionId,
    userId: params.userId,
    tokenHash,
    userAgent,
    ipAddress,
    authMethod: params.authMethod,
    pinVerifiedAt: params.pinVerified ? nowIso : null,
    lastActiveAt: nowIso,
    expiresAt: expiresAtDate.toISOString(),
    revokedAt: null,
    createdAt: nowIso,
  });

  await setSessionCookie(token, expiresAtDate);

  return { sessionId, expiresAt: expiresAtDate };
}

export async function getSession(): Promise<AuthContextResult | null> {
  await ensureDbReady();

  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const rows = await db
    .select({
      session: sessions,
      user: users,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, nowIso)
      )
    )
    .limit(1);

  if (rows.length === 0) {
    return null;
  }

  const { session, user } = rows[0];
  const oauthRows = await db
    .select({ provider: oauthAccounts.provider })
    .from(oauthAccounts)
    .where(eq(oauthAccounts.userId, user.id));

  const hasGoogle = oauthRows.some((o) => o.provider === "google");
  const hasPin = Boolean(user.pinHash);
  const idleMs = Math.max(1, user.pinIdleMinutes || 15) * 60_000;
  const lastActiveMs = Date.parse(session.lastActiveAt) || 0;

  let isLocked = false;
  if (hasPin) {
    if (!session.pinVerifiedAt) {
      isLocked = true;
    } else if (nowMs - lastActiveMs > idleMs) {
      isLocked = true;
      await db
        .update(sessions)
        .set({ pinVerifiedAt: null })
        .where(eq(sessions.id, session.id));
    }
  }

  if (!isLocked && nowMs - lastActiveMs > LAST_ACTIVE_THROTTLE_MS) {
    await db
      .update(sessions)
      .set({ lastActiveAt: nowIso })
      .where(eq(sessions.id, session.id));
  }

  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    hasPassword: Boolean(user.passwordHash),
    hasGoogle,
    hasPin,
    pinLength: user.pinLength === 4 ? 4 : 6,
    pinIdleMinutes: user.pinIdleMinutes || 15,
    canAccessEstate: canAccessEstate(user.email, user.emailVerified),
  };

  return {
    status: isLocked ? "LOCKED" : "ACTIVE",
    user: authUser,
    sessionId: session.id,
    authMethod: session.authMethod === "google" ? "google" : "password",
  };
}

export async function requirePageAuth(nextPath?: string): Promise<AuthContextResult> {
  const ctx = await getSession();
  const nextQuery =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? `?next=${encodeURIComponent(nextPath)}`
      : "";

  if (!ctx) {
    redirect(`/login${nextQuery}`);
  }
  if (ctx.status === "LOCKED") {
    redirect(`/unlock${nextQuery}`);
  }
  return ctx;
}

export async function requireApiAuth(): Promise<AuthContextResult> {
  const ctx = await getSession();
  if (!ctx) {
    throw new AuthError("Authentication required", 401, "UNAUTHENTICATED");
  }
  if (ctx.status === "LOCKED") {
    throw new AuthError("Vault is locked. Verify your PIN to continue.", 423, "PIN_LOCKED");
  }
  return ctx;
}

export async function revokeCurrentSession() {
  const ctx = await getSession();
  if (ctx) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date().toISOString() })
      .where(eq(sessions.id, ctx.sessionId));
  }
  await clearSessionCookie();
}

export async function revokeAllUserSessions(userId: string) {
  await db
    .update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
  await clearSessionCookie();
}
