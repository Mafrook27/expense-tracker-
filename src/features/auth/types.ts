export type AuthSessionStatus = "ACTIVE" | "LOCKED";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  hasGoogle: boolean;
  hasPin: boolean;
  pinLength: 4 | 6;
  pinIdleMinutes: number;
}

export interface AuthSessionInfo {
  id: string;
  authMethod: "password" | "google";
  userAgent: string | null;
  ipAddress: string | null;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface AuthContextResult {
  status: AuthSessionStatus;
  user: AuthUser;
  sessionId: string;
  authMethod: "password" | "google";
}
