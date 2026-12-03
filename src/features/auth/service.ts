import { and, desc, eq, isNull } from "drizzle-orm";
import { db, ensureDbReady } from "@/shared/db/client";
import { oauthAccounts } from "@/shared/db/tables/oauth-accounts";
import { sessions } from "@/shared/db/tables/sessions";
import { users } from "@/shared/db/tables/users";
import {
  DUMMY_SECRET_HASH,
  hashSecret,
  verifySecret,
} from "@/shared/security/crypto";
import type { VerifiedGoogleProfile } from "./google";
import type { LoginInput, RegisterInput, SetupPinInput } from "./schemas";
import { AuthError } from "./session";
import type { AuthSessionInfo } from "./types";

const MAX_PIN_ATTEMPTS_LOCK = 5;
const MAX_PIN_ATTEMPTS_REVOKE = 10;
const PIN_LOCKOUT_MS = 15 * 60 * 1000;

export async function registerWithEmail(input: RegisterInput) {
  await ensureDbReady();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing) {
    throw new AuthError(
      "Unable to create account with this email. Try signing in instead.",
      409,
      "AUTH_FAILED"
    );
  }

  const nowIso = new Date().toISOString();
  const userId = `usr-${crypto.randomUUID().slice(0, 12)}`;
  const [passwordHash, pinHash] = await Promise.all([
    hashSecret(input.password),
    input.pin ? hashSecret(input.pin) : Promise.resolve(null),
  ]);

  await db.insert(users).values({
    id: userId,
    email: input.email,
    name: input.name,
    avatarUrl: null,
    passwordHash,
    emailVerified: false,
    pinHash,
    pinLength: input.pin ? input.pin.length : 6,
    pinFailedAttempts: 0,
    pinLockedUntil: null,
    pinIdleMinutes: 15,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  return {
    userId,
    email: input.email,
    name: input.name,
    hasPin: Boolean(pinHash),
  };
}

export async function loginWithEmail(input: LoginInput) {
  await ensureDbReady();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  const hashToCheck = user?.passwordHash ?? DUMMY_SECRET_HASH;
  const matches = await verifySecret(input.password, hashToCheck);

  if (!user || !user.passwordHash || !matches) {
    throw new AuthError("Invalid email or password", 401, "AUTH_FAILED");
  }

  return {
    userId: user.id,
    hasPin: Boolean(user.pinHash),
  };
}

export async function upsertGoogleUser(profile: VerifiedGoogleProfile) {
  await ensureDbReady();
  const nowIso = new Date().toISOString();

  const [linked] = await db
    .select()
    .from(oauthAccounts)
    .where(
      and(
        eq(oauthAccounts.provider, "google"),
        eq(oauthAccounts.providerAccountId, profile.sub)
      )
    )
    .limit(1);

  if (linked) {
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, linked.userId))
      .limit(1);

    if (existingUser) {
      await db
        .update(users)
        .set({
          avatarUrl: existingUser.avatarUrl || profile.picture,
          emailVerified: true,
          updatedAt: nowIso,
        })
        .where(eq(users.id, existingUser.id));

      return {
        userId: existingUser.id,
        hasPin: Boolean(existingUser.pinHash),
        isNewUser: false,
      };
    }
  }

  const [emailUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, profile.email))
    .limit(1);

  if (emailUser) {
    await db.insert(oauthAccounts).values({
      id: `oa-${crypto.randomUUID().slice(0, 12)}`,
      userId: emailUser.id,
      provider: "google",
      providerAccountId: profile.sub,
      email: profile.email,
      createdAt: nowIso,
    });

    await db
      .update(users)
      .set({
        avatarUrl: emailUser.avatarUrl || profile.picture,
        emailVerified: true,
        updatedAt: nowIso,
      })
      .where(eq(users.id, emailUser.id));

    return {
      userId: emailUser.id,
      hasPin: Boolean(emailUser.pinHash),
      isNewUser: false,
    };
  }

  const userId = `usr-${crypto.randomUUID().slice(0, 12)}`;
  await db.insert(users).values({
    id: userId,
    email: profile.email,
    name: profile.name,
    avatarUrl: profile.picture,
    passwordHash: null,
    emailVerified: true,
    pinHash: null,
    pinLength: 6,
    pinFailedAttempts: 0,
    pinLockedUntil: null,
    pinIdleMinutes: 15,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  await db.insert(oauthAccounts).values({
    id: `oa-${crypto.randomUUID().slice(0, 12)}`,
    userId,
    provider: "google",
    providerAccountId: profile.sub,
    email: profile.email,
    createdAt: nowIso,
  });

  return {
    userId,
    hasPin: false,
    isNewUser: true,
  };
}

export async function setupOrUpdatePin(params: {
  userId: string;
  sessionId: string;
  input: SetupPinInput;
}) {
  await ensureDbReady();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, params.userId))
    .limit(1);

  if (!user) {
    throw new AuthError("User not found", 404, "AUTH_FAILED");
  }

  if (user.pinHash) {
    const validCurrent =
      (params.input.currentPin &&
        (await verifySecret(params.input.currentPin, user.pinHash))) ||
      (params.input.password &&
        user.passwordHash &&
        (await verifySecret(params.input.password, user.passwordHash)));

    if (!validCurrent) {
      throw new AuthError(
        "Enter your current PIN or account password to update your PIN.",
        401,
        "AUTH_FAILED"
      );
    }
  }

  const nowIso = new Date().toISOString();
  const pinHash = await hashSecret(params.input.pin);

  await db
    .update(users)
    .set({
      pinHash,
      pinLength: params.input.pin.length,
      pinIdleMinutes: params.input.pinIdleMinutes,
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      updatedAt: nowIso,
    })
    .where(eq(users.id, user.id));

  await db
    .update(sessions)
    .set({ pinVerifiedAt: nowIso, lastActiveAt: nowIso })
    .where(eq(sessions.id, params.sessionId));

  return {
    hasPin: true,
    pinLength: params.input.pin.length as 4 | 6,
    pinIdleMinutes: params.input.pinIdleMinutes,
  };
}

export async function verifyPinForSession(params: {
  userId: string;
  sessionId: string;
  pin: string;
}) {
  await ensureDbReady();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, params.userId))
    .limit(1);

  if (!user || !user.pinHash) {
    throw new AuthError("PIN is not configured for this account", 400, "AUTH_FAILED");
  }

  const nowMs = Date.now();
  if (user.pinLockedUntil && Date.parse(user.pinLockedUntil) > nowMs) {
    const retryAfterSec = Math.ceil((Date.parse(user.pinLockedUntil) - nowMs) / 1000);
    throw new AuthError(
      `Too many incorrect PIN attempts. Try again in ${Math.ceil(retryAfterSec / 60)} min or sign in again.`,
      429,
      "PIN_LOCKED"
    );
  }

  const matches = await verifySecret(params.pin, user.pinHash);
  if (!matches) {
    const nextAttempts = user.pinFailedAttempts + 1;
    if (nextAttempts >= MAX_PIN_ATTEMPTS_REVOKE) {
      await db
        .update(users)
        .set({
          pinFailedAttempts: 0,
          pinLockedUntil: new Date(nowMs + PIN_LOCKOUT_MS).toISOString(),
          updatedAt: new Date(nowMs).toISOString(),
        })
        .where(eq(users.id, user.id));
      await db
        .update(sessions)
        .set({ revokedAt: new Date(nowMs).toISOString() })
        .where(eq(sessions.id, params.sessionId));

      throw new AuthError(
        "Session signed out after repeated failed PIN attempts. Please sign in with email or Google.",
        401,
        "UNAUTHENTICATED"
      );
    }

    const lockedUntil =
      nextAttempts >= MAX_PIN_ATTEMPTS_LOCK
        ? new Date(nowMs + PIN_LOCKOUT_MS).toISOString()
        : null;

    await db
      .update(users)
      .set({
        pinFailedAttempts: nextAttempts,
        pinLockedUntil: lockedUntil,
        updatedAt: new Date(nowMs).toISOString(),
      })
      .where(eq(users.id, user.id));

    const remaining = MAX_PIN_ATTEMPTS_LOCK - nextAttempts;
    throw new AuthError(
      remaining > 0
        ? `Incorrect PIN (${remaining} ${remaining === 1 ? "attempt" : "attempts"} left before temporary lockout).`
        : "Incorrect PIN. Temporary 15-minute PIN lockout active.",
      remaining > 0 ? 401 : 429,
      "AUTH_FAILED"
    );
  }

  const nowIso = new Date(nowMs).toISOString();
  await db
    .update(users)
    .set({
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      updatedAt: nowIso,
    })
    .where(eq(users.id, user.id));

  await db
    .update(sessions)
    .set({
      pinVerifiedAt: nowIso,
      lastActiveAt: nowIso,
    })
    .where(eq(sessions.id, params.sessionId));

  return { unlocked: true };
}

export async function lockCurrentSession(sessionId: string) {
  await ensureDbReady();
  await db
    .update(sessions)
    .set({ pinVerifiedAt: null })
    .where(eq(sessions.id, sessionId));
}

export async function disablePin(params: {
  userId: string;
  currentPin?: string;
  password?: string;
}) {
  await ensureDbReady();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, params.userId))
    .limit(1);

  if (!user || !user.pinHash) {
    return { hasPin: false };
  }

  const verified =
    (params.currentPin && (await verifySecret(params.currentPin, user.pinHash))) ||
    (params.password &&
      user.passwordHash &&
      (await verifySecret(params.password, user.passwordHash)));

  if (!verified) {
    throw new AuthError(
      "Confirm your current PIN or password to remove the vault PIN.",
      401,
      "AUTH_FAILED"
    );
  }

  await db
    .update(users)
    .set({
      pinHash: null,
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(users.id, user.id));

  return { hasPin: false };
}

export async function listUserSessions(
  userId: string,
  currentSessionId: string
): Promise<AuthSessionInfo[]> {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)))
    .orderBy(desc(sessions.lastActiveAt));

  return rows.map((s) => ({
    id: s.id,
    authMethod: s.authMethod === "google" ? "google" : "password",
    userAgent: s.userAgent,
    ipAddress: s.ipAddress,
    lastActiveAt: s.lastActiveAt,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    isCurrent: s.id === currentSessionId,
  }));
}

export async function revokeUserSessionById(userId: string, sessionId: string) {
  await ensureDbReady();
  await db
    .update(sessions)
    .set({ revokedAt: new Date().toISOString() })
    .where(and(eq(sessions.userId, userId), eq(sessions.id, sessionId)));
}
