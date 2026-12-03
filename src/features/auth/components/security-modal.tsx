"use client";

import React, { useCallback, useEffect, useState } from "react";
import { KeyRound, Laptop, Lock, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { AuthSessionInfo } from "@/features/auth/types";
import { useAuth } from "@/shared/providers/auth-provider";
import { ModalPortal } from "@/shared/ui/modal-portal";

interface SecurityModalProps {
  open: boolean;
  onClose: () => void;
}

export function SecurityModal({ open, onClose }: SecurityModalProps) {
  if (!open) return null;
  return <SecurityModalBody onClose={onClose} />;
}

function SecurityModalBody({ onClose }: { onClose: () => void }) {
  const {
    state: { user },
    actions: { refreshAuth, lockVault, logout },
  } = useAuth();

  const [pinLength, setPinLength] = useState<4 | 6>(user?.pinLength ?? 6);
  const [newPin, setNewPin] = useState("");
  const [currentPinOrPass, setCurrentPinOrPass] = useState("");
  const [idleMinutes, setIdleMinutes] = useState<number>(
    user?.pinIdleMinutes ?? 15
  );
  const [savingPin, setSavingPin] = useState(false);
  const [sessions, setSessions] = useState<AuthSessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch("/api/auth/sessions", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { sessions: AuthSessionInfo[] };
        setSessions(data.sessions);
      }
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/sessions", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sessions: AuthSessionInfo[] } | null) => {
        if (!active) return;
        if (data) setSessions(data.sessions);
        setLoadingSessions(false);
      })
      .catch(() => {
        if (active) setLoadingSessions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length !== pinLength || !/^\d+$/.test(newPin)) {
      toast.error(`PIN must be ${pinLength} digits`);
      return;
    }

    setSavingPin(true);
    try {
      const isPinCred =
        user?.hasPin && /^(\d{4}|\d{6})$/.test(currentPinOrPass);
      const res = await fetch("/api/auth/pin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin: newPin,
          pinIdleMinutes: idleMinutes,
          ...(user?.hasPin
            ? isPinCred
              ? { currentPin: currentPinOrPass }
              : { password: currentPinOrPass }
            : {}),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not update PIN");
      }
      await refreshAuth();
      setNewPin("");
      setCurrentPinOrPass("");
      toast.success(user?.hasPin ? "Vault PIN updated" : "Vault PIN enabled");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save PIN");
    } finally {
      setSavingPin(false);
    }
  };

  const handleRemovePin = async () => {
    if (!currentPinOrPass) {
      toast.error("Enter your current PIN or password above to remove PIN");
      return;
    }
    setSavingPin(true);
    try {
      const isPinCred = /^(\d{4}|\d{6})$/.test(currentPinOrPass);
      const res = await fetch("/api/auth/pin", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isPinCred
            ? { currentPin: currentPinOrPass }
            : { password: currentPinOrPass }
        ),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not remove PIN");
      }
      await refreshAuth();
      setCurrentPinOrPass("");
      toast.success("Vault PIN removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove PIN");
    } finally {
      setSavingPin(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    const res = await fetch(`/api/auth/sessions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Device session revoked");
      await loadSessions();
    } else {
      toast.error("Could not revoke session");
    }
  };

  return (
    <ModalPortal>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="security-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:max-h-[90dvh] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="security-modal-title"
              className="font-display text-2xl tracking-tight text-[var(--foreground)]"
            >
              Vault Security & PIN
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              Manage quick-unlock PIN, idle timeout, and active devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Account Protection Summary */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
            <span className="font-medium text-[var(--foreground)]">
              AES-256-GCM field encryption active
            </span>
          </div>
          {user?.hasPin ? (
            <button
              type="button"
              onClick={() => void lockVault()}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-foreground)] hover:opacity-90"
            >
              <Lock className="h-3 w-3" />
              Lock now
            </button>
          ) : null}
        </div>

        {/* PIN Form */}
        <form
          onSubmit={handleSavePin}
          className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/65 p-4"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--foreground)]">
              <KeyRound className="h-3.5 w-3.5 text-[var(--primary)]" />
              {user?.hasPin ? "Update Quick-Unlock PIN" : "Enable Quick-Unlock PIN"}
            </span>
            <div className="inline-flex rounded-full bg-[var(--secondary)] p-0.5">
              {([4, 6] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => {
                    setPinLength(len);
                    setNewPin("");
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    pinLength === len
                      ? "bg-[var(--card)] text-[var(--foreground)] shadow-2xs"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  {len}d
                </button>
              ))}
            </div>
          </div>

          {user?.hasPin ? (
            <label className="block text-[11px] font-medium text-[var(--muted-foreground)]">
              Current PIN {user.hasPassword ? "or account password" : ""}
              <input
                type="password"
                required
                placeholder="Verify current PIN or password"
                value={currentPinOrPass}
                onChange={(e) => setCurrentPinOrPass(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          ) : null}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="block text-[11px] font-medium text-[var(--muted-foreground)]">
              New {pinLength}-digit PIN
              <input
                type="password"
                inputMode="numeric"
                pattern="\d*"
                maxLength={pinLength}
                required
                placeholder={pinLength === 4 ? "••••" : "••••••"}
                value={newPin}
                onChange={(e) =>
                  setNewPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))
                }
                className="no-spinner mt-1 w-full rounded-lg border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-center font-mono text-sm tracking-[0.35em] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-[11px] font-medium text-[var(--muted-foreground)]">
              Idle auto-lock
              <select
                value={idleMinutes}
                onChange={(e) => setIdleMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--input)] bg-[var(--card)] px-2.5 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              >
                <option value={5}>5 min</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={60}>60 min</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {user?.hasPin ? (
              <button
                type="button"
                disabled={savingPin}
                onClick={handleRemovePin}
                className="text-xs font-medium text-[var(--destructive)] hover:underline disabled:opacity-50"
              >
                Disable PIN
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={savingPin}
              className="rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-95 disabled:opacity-60"
            >
              {savingPin ? "Saving..." : user?.hasPin ? "Update PIN" : "Save PIN"}
            </button>
          </div>
        </form>

        {/* Active Sessions */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--foreground)]">
              Active Device Sessions ({sessions.length})
            </span>
            <button
              type="button"
              onClick={() => void logout(true)}
              className="text-[11px] font-medium text-[var(--destructive)] hover:underline"
            >
              Sign out all devices
            </button>
          </div>

          {loadingSessions ? (
            <div className="skeleton-shimmer h-14 w-full rounded-xl" />
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Laptop className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                      <span className="truncate font-medium text-[var(--foreground)]">
                        {s.authMethod === "google" ? "Google OAuth" : "Email & Key"}
                        {s.isCurrent ? " · This device" : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-[var(--muted-foreground)]">
                      {s.ipAddress ? `${s.ipAddress} · ` : ""}
                      Active {s.lastActiveAt.slice(0, 16).replace("T", " ")} UTC
                    </p>
                  </div>
                  {!s.isCurrent ? (
                    <button
                      type="button"
                      onClick={() => void handleRevokeSession(s.id)}
                      title="Revoke session"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--destructive)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
