"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/shared/providers/auth-provider";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { AuthShell } from "@/features/auth/components/auth-shell";
import {
  VaultAuthIllustration,
  type VaultAuthStage,
} from "@/features/auth/components/vault-auth-illustration";

interface AuthScreenProps {
  mode: "login" | "register";
  googleEnabled: boolean;
  isDemoAvailable: boolean;
  nextPath?: string;
  oauthError?: string;
}

const OAUTH_ERRORS: Record<string, string> = {
  google_not_configured:
    "Google sign-in isn't enabled yet on this server. Use email below.",
  google_cancelled: "Google sign-in was cancelled.",
  google_state_invalid: "Google sign-in session expired. Please try again.",
  google_state_mismatch: "Security state mismatch during Google sign-in.",
  google_verify_failed: "Could not verify your Google account. Please try again.",
};

export function AuthScreen({
  mode,
  googleEnabled,
  isDemoAvailable,
  nextPath = "/",
  oauthError,
}: AuthScreenProps) {
  const router = useRouter();
  const {
    actions: { refreshAuth },
  } = useAuth();

  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [stage, setStage] = useState<VaultAuthStage>(oauthError ? "error" : "idle");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    oauthError ? (OAUTH_ERRORS[oauthError] ?? "Authentication error") : null
  );

  const pwChecks = useMemo(
    () => ({
      length: password.length >= 8,
      letter: /[A-Za-z]/.test(password),
      number: /\d/.test(password),
    }),
    [password]
  );

  const fillDemoCredentials = () => {
    setEmail("demo@outlay.app");
    setPassword("OutlayDemo123!");
    setStage("password");
    setErrorMsg(null);
    toast.info("Demo credentials filled (PIN: 123456)");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    setStage("password");

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? {
            name: name.trim(),
            email: email.trim(),
            password,
          }
        : {
            email: email.trim(),
            password,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        hasPin?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setStage("error");
        setErrorMsg(data.error || "Authentication failed");
        return;
      }

      setStage("success");
      await refreshAuth();
      toast.success(isRegister ? "Account created" : "Signed in to Outlay");

      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

      setTimeout(() => {
        if (isRegister) {
          router.push(`/setup-pin?next=${encodeURIComponent(safeNext)}`);
        } else {
          router.push(safeNext);
        }
        router.refresh();
      }, 380);
    } catch {
      setStage("error");
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const googleHref = `/api/auth/google?next=${encodeURIComponent(nextPath)}`;

  const handleGoogleDisabledClick = () => {
    setStage("error");
    toast.info(OAUTH_ERRORS.google_not_configured);
  };

  const googleButtonContent = (
    <>
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>{isRegister ? "Continue with Google" : "Sign in with Google"}</span>
    </>
  );

  const variant = isRegister ? "register" : "login";

  return (
    <AuthShell>
          <div className="surface-clay rounded-2xl p-4 sm:p-6">
            {/* Brand + Lottie */}
            <div className="mb-2 flex flex-col items-center text-center">
              <BrandLogo size="sm" />
              <div className="mt-1.5">
                <VaultAuthIllustration
                  variant={variant}
                  stage={stage}
                  size={isRegister ? "sm" : "md"}
                />
              </div>
            </div>

            <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
              <h2 className="font-display text-xl tracking-tight text-[var(--foreground)] sm:text-2xl">
                {isRegister ? "Create Account" : "Sign In"}
              </h2>
              {isDemoAvailable && !isRegister ? (
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--secondary)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)]"
                >
                  <Sparkles className="h-3 w-3 text-[var(--terracotta)]" />
                  Fill Demo
                </button>
              ) : null}
            </div>

            {errorMsg ? (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-[var(--destructive)]/35 bg-[var(--terracotta-soft)] px-3 py-2 text-xs font-medium text-[var(--destructive)]"
              >
                {errorMsg}
              </div>
            ) : null}

            {googleEnabled ? (
              <a
                href={googleHref}
                onClick={() => {
                  setStage("google");
                  setErrorMsg(null);
                }}
                onMouseEnter={() => {
                  if (stage === "idle") setStage("google");
                }}
                onMouseLeave={() => {
                  if (stage === "google") setStage("idle");
                }}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] active:scale-[0.99]"
              >
                {googleButtonContent}
              </a>
            ) : (
              <button
                type="button"
                onClick={handleGoogleDisabledClick}
                onMouseEnter={() => {
                  if (stage === "idle") setStage("google");
                }}
                onMouseLeave={() => {
                  if (stage === "google") setStage("idle");
                }}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)] active:scale-[0.99] disabled:opacity-60"
              >
                {googleButtonContent}
              </button>
            )}

            <div className="my-2.5 flex items-center gap-3 sm:my-3.5">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                or email
              </span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-2 sm:space-y-3">
              {isRegister ? (
                <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                  Full name
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    placeholder="e.g., Arjun Mehta"
                    value={name}
                    onFocus={() => setStage("email")}
                    onChange={(e) => {
                      setName(e.target.value);
                      setStage("email");
                    }}
                    className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)] sm:py-2"
                  />
                </label>
              ) : null}

              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Email address
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@domain.com"
                  value={email}
                  onFocus={() => setStage("email")}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setStage("email");
                    setErrorMsg(null);
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-1.5 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)] sm:py-2"
                />
              </label>

              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Password
                <div className="relative mt-1">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    placeholder={isRegister ? "At least 8 characters" : "Enter password"}
                    value={password}
                    onFocus={() => setStage("password")}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setStage("password");
                      setErrorMsg(null);
                    }}
                    className="w-full rounded-xl border border-[var(--input)] bg-[var(--background)] py-1.5 pr-10 pl-3 text-sm text-[var(--foreground)] outline-none transition-colors focus:border-[var(--ring)] sm:py-2"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-2 flex items-center px-1.5 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>

              {isRegister ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                  {[
                    { ok: pwChecks.length, label: "8+ chars" },
                    { ok: pwChecks.letter, label: "1 letter" },
                    { ok: pwChecks.number, label: "1 number" },
                  ].map((rule) => (
                    <span
                      key={rule.label}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                        rule.ok
                          ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                          : "bg-[var(--secondary)] text-[var(--muted-foreground)]"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {rule.label}
                    </span>
                  ))}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting || stage === "success"}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-[var(--primary-foreground)] shadow-xs transition-all duration-200 hover:opacity-95 active:scale-[0.99] disabled:opacity-75"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : stage === "success" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>
                  {stage === "success"
                    ? "Connected"
                    : submitting
                      ? isRegister
                        ? "Creating Account..."
                        : "Signing In..."
                      : isRegister
                        ? "Continue to PIN Setup"
                        : "Sign In"}
                </span>
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-[var(--muted-foreground)] sm:mt-4">
              {isRegister ? "Already have an account?" : "New to Outlay?"}{" "}
              <Link
                href={
                  isRegister
                    ? `/login${nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : ""}`
                    : `/register${nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : ""}`
                }
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                {isRegister ? "Sign in" : "Create account"}
              </Link>
            </p>
          </div>
    </AuthShell>
  );
}
