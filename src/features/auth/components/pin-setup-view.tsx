"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/shared/providers/auth-provider";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { AuthShell } from "@/features/auth/components/auth-shell";
import {
  VaultAuthIllustration,
  type VaultAuthStage,
} from "@/features/auth/components/vault-auth-illustration";

interface PinSetupViewProps {
  userName: string;
  nextPath?: string;
}

export function PinSetupView({ userName, nextPath = "/" }: PinSetupViewProps) {
  const router = useRouter();
  const {
    actions: { refreshAuth },
  } = useAuth();

  const [pinLength, setPinLength] = useState<4 | 6>(6);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState<5 | 15 | 30 | 60>(15);
  const [stage, setStage] = useState<VaultAuthStage>("pin");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (pin.length !== pinLength || !/^\d+$/.test(pin)) {
      setStage("error");
      setErrorMsg(`Enter a ${pinLength}-digit numeric PIN.`);
      return;
    }
    if (pin !== confirmPin) {
      setStage("error");
      setErrorMsg("PIN confirmation does not match.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/pin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          pinIdleMinutes: idleMinutes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setStage("error");
        setErrorMsg(data.error || "Could not save PIN");
        return;
      }

      setStage("success");
      await refreshAuth();
      toast.success("Quick-unlock PIN active");
      setTimeout(() => {
        router.push(nextPath);
        router.refresh();
      }, 420);
    } catch {
      setStage("error");
      setErrorMsg("Failed to save PIN. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell>
          <div className="surface-clay rounded-2xl p-4 sm:p-6">
            {/* Brand + Lottie */}
            <div className="mb-2 flex flex-col items-center text-center">
              <BrandLogo size="sm" />
              <div className="mt-1.5">
                <VaultAuthIllustration
                  variant="pin-setup"
                  stage={stage}
                  pinFilled={pin.length}
                  pinTotal={pinLength}
                  size="sm"
                />
              </div>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Hi {userName}, unlock in seconds after idle time.
              </p>
            </div>

            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-xl tracking-tight text-[var(--foreground)] sm:text-2xl">
                Set Quick PIN
              </h2>
              <div className="inline-flex rounded-full bg-[var(--secondary)] p-0.5">
                {([4, 6] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => {
                      setPinLength(len);
                      setPin("");
                      setConfirmPin("");
                      setStage("pin");
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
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

            {errorMsg ? (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-[var(--destructive)]/35 bg-[var(--terracotta-soft)] px-3 py-2 text-xs font-medium text-[var(--destructive)]"
              >
                {errorMsg}
              </div>
            ) : null}

            {/* Spring-Pop Visual Slot Preview */}
            <div className="mb-3.5 flex items-center justify-center gap-2">
              {Array.from({ length: pinLength }, (_, idx) => {
                const digit = pin[idx];
                return (
                  <span
                    key={idx}
                    className={`flex h-9 w-8 items-center justify-center rounded-lg border transition-colors ${
                      digit
                        ? "border-[var(--primary)] bg-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--background)]"
                    }`}
                  >
                    {digit ? (
                      showPin ? (
                        <span
                          key={`${idx}-${digit}`}
                          className="animate-pin-pop font-mono text-sm font-semibold text-[var(--foreground)]"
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
                aria-label={showPin ? "Hide PIN" : "Show PIN"}
                className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
              >
                {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-2.5 sm:space-y-3">
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                New {pinLength}-digit PIN
                <input
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  pattern="\d*"
                  maxLength={pinLength}
                  required
                  placeholder={pinLength === 4 ? "••••" : "••••••"}
                  value={pin}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, pinLength);
                    setPin(digits);
                    setStage("pin");
                    setErrorMsg(null);
                  }}
                  className="no-spinner mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-center font-mono text-base tracking-[0.45em] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>

              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Confirm PIN
                <input
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  pattern="\d*"
                  maxLength={pinLength}
                  required
                  placeholder={pinLength === 4 ? "••••" : "••••••"}
                  value={confirmPin}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, pinLength);
                    setConfirmPin(digits);
                    setStage("pin");
                    setErrorMsg(null);
                  }}
                  className="no-spinner mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-center font-mono text-base tracking-[0.45em] text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <span className="text-xs font-medium text-[var(--muted-foreground)]">
                  Auto-lock after
                </span>
                <select
                  aria-label="Lock after inactivity"
                  value={idleMinutes}
                  onChange={(e) =>
                    setIdleMinutes(Number(e.target.value) as 5 | 15 | 30 | 60)
                  }
                  className="rounded-lg border border-[var(--input)] bg-[var(--background)] px-2.5 py-1.5 text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                >
                  <option value={5}>5 min</option>
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={saving || stage === "success"}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 disabled:opacity-70"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : stage === "success" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : null}
                <span>
                  {saving
                    ? "Saving PIN..."
                    : stage === "success"
                      ? "PIN Active"
                      : "Save PIN & Continue"}
                </span>
              </button>
            </form>

            <div className="mt-3.5 text-center">
              <Link
                href={nextPath}
                className="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:underline"
              >
                Skip for now
              </Link>
            </div>
          </div>
    </AuthShell>
  );
}
