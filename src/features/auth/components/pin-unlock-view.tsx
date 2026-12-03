"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Delete, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/shared/providers/auth-provider";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { AuthShell } from "@/features/auth/components/auth-shell";
import {
  VaultAuthIllustration,
  type VaultAuthStage,
} from "@/features/auth/components/vault-auth-illustration";

interface PinUnlockViewProps {
  userName: string;
  userEmail: string;
  pinLength: 4 | 6;
  nextPath?: string;
}

export function PinUnlockView({
  userName,
  userEmail,
  pinLength,
  nextPath = "/",
}: PinUnlockViewProps) {
  const router = useRouter();
  const {
    actions: { refreshAuth, logout },
  } = useAuth();

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [stage, setStage] = useState<VaultAuthStage>("pin");
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitPin = useCallback(
    async (value: string) => {
      if (verifying || value.length !== pinLength) return;
      setVerifying(true);
      setErrorMsg(null);
      try {
        const res = await fetch("/api/auth/pin/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: value }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          code?: string;
        };

        if (!res.ok) {
          setStage("error");
          setPin("");
          setErrorMsg(data.error || "Incorrect PIN");
          if (data.code === "UNAUTHENTICATED") {
            toast.error("Session ended. Please sign in again.");
            router.push("/login");
            router.refresh();
          }
          return;
        }

        setStage("success");
        await refreshAuth();
        toast.success("Unlocked");
        setTimeout(() => {
          router.push(nextPath);
          router.refresh();
        }, 400);
      } catch {
        setStage("error");
        setPin("");
        setErrorMsg("Verification failed. Please retry.");
      } finally {
        setVerifying(false);
      }
    },
    [nextPath, pinLength, refreshAuth, router, verifying]
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (verifying || pin.length >= pinLength) return;
      const next = `${pin}${d}`;
      setPin(next);
      setStage("pin");
      setErrorMsg(null);
      if (next.length === pinLength) {
        void submitPin(next);
      }
    },
    [pin, pinLength, submitPin, verifying]
  );

  const popDigit = useCallback(() => {
    if (verifying || pin.length === 0) return;
    setPin((prev) => prev.slice(0, -1));
    setStage("pin");
    setErrorMsg(null);
  }, [pin.length, verifying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        popDigit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popDigit, pushDigit]);

  return (
    <AuthShell>
          <div className="surface-clay rounded-2xl p-4 text-center sm:p-6">
            {/* Brand + Padlock Lottie */}
            <div className="mb-2 flex flex-col items-center">
              <BrandLogo size="sm" />
              <div className="mt-1.5">
                <VaultAuthIllustration
                  variant="pin-unlock"
                  stage={stage}
                  pinFilled={pin.length}
                  pinTotal={pinLength}
                  size="xs"
                />
              </div>
              <h2 className="font-display mt-1 text-xl tracking-tight text-[var(--foreground)]">
                Hi, {userName}
              </h2>
              <p className="max-w-full truncate text-xs text-[var(--muted-foreground)]">
                Enter your {pinLength}-digit PIN for {userEmail}
              </p>
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-[var(--destructive)]/35 bg-[var(--terracotta-soft)] px-3 py-2 text-xs font-medium text-[var(--destructive)]"
              >
                {errorMsg}
              </div>
            ) : null}

            {/* Spring-Pop PIN Slots + Show/Hide Toggle */}
            <div
              className={`mt-2 mb-4 flex items-center justify-center gap-2 ${
                stage === "error" ? "animate-auth-shake" : ""
              }`}
            >
              {Array.from({ length: pinLength }, (_, idx) => {
                const digit = pin[idx];
                const filled = Boolean(digit);
                const isNext = idx === pin.length && stage !== "success";
                return (
                  <span
                    key={idx}
                    className={`flex h-11 w-9 items-center justify-center rounded-xl border transition-all duration-150 ${
                      stage === "error"
                        ? "border-[var(--destructive)] bg-[var(--terracotta-soft)]"
                        : stage === "success" || filled
                          ? "border-[var(--primary)] bg-[var(--accent)]"
                          : isNext
                            ? "border-[var(--ring)]/65 bg-[var(--card)] ring-2 ring-[var(--ring)]/15"
                            : "border-[var(--border)] bg-[var(--background)]"
                    }`}
                  >
                    {filled ? (
                      showPin ? (
                        <span
                          key={`${idx}-${digit}`}
                          className="animate-pin-pop font-mono text-base font-semibold tabular-nums text-[var(--foreground)]"
                        >
                          {digit}
                        </span>
                      ) : (
                        <span
                          key={`${idx}-dot`}
                          className="animate-pin-pop h-2.5 w-2.5 rounded-full bg-[var(--primary)]"
                        />
                      )
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-[var(--border)]" />
                    )}
                  </span>
                );
              })}

              <button
                type="button"
                onClick={() => setShowPin((prev) => !prev)}
                aria-label={showPin ? "Hide PIN digits" : "Show PIN digits"}
                className="ml-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Tactile Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={verifying || stage === "success"}
                  onClick={() => pushDigit(digit)}
                  className="h-10 rounded-xl border border-[var(--border)] bg-[var(--background)] font-display text-lg tabular-nums text-[var(--foreground)] transition-all hover:bg-[var(--secondary)] active:scale-95 disabled:opacity-60 sm:h-11"
                >
                  {digit}
                </button>
              ))}
              <div className="flex items-center justify-center">
                {verifying ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
                ) : null}
              </div>
              <button
                type="button"
                disabled={verifying || stage === "success"}
                onClick={() => pushDigit("0")}
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--background)] font-display text-lg tabular-nums text-[var(--foreground)] transition-all hover:bg-[var(--secondary)] active:scale-95 disabled:opacity-60 sm:h-11"
              >
                0
              </button>
              <button
                type="button"
                disabled={verifying || pin.length === 0}
                onClick={popDigit}
                aria-label="Delete digit"
                className="flex h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] disabled:opacity-40 sm:h-11"
              >
                <Delete className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={verifying}
              onClick={() => void logout(false)}
              className="mt-4 text-xs font-medium text-[var(--primary)] hover:underline disabled:opacity-50"
            >
              Use a different account
            </button>
          </div>
    </AuthShell>
  );
}
