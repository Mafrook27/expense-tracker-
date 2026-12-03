"use client";

import React from "react";
import dynamic from "next/dynamic";

export type VaultAuthStage =
  | "idle"
  | "email"
  | "password"
  | "google"
  | "pin"
  | "success"
  | "error";

export type VaultAuthVariant = "login" | "register" | "pin-setup" | "pin-unlock";

interface VaultAuthIllustrationProps {
  stage: VaultAuthStage;
  pinFilled?: number;
  pinTotal?: number;
  variant?: VaultAuthVariant;
  size?: "xs" | "sm" | "md" | "lg";
}

const LottiePlayer = dynamic(
  () =>
    import("./lottie-player-client").then((mod) => mod.LottiePlayerClient),
  {
    ssr: false,
    loading: () => <div className="skeleton-shimmer h-full w-full rounded-2xl" />,
  }
);

const VARIANT_URL: Record<VaultAuthVariant, string> = {
  login: "/lottie/auth-login.json",
  register: "/lottie/auth-register.json",
  "pin-setup": "/lottie/pin-create.json",
  "pin-unlock": "/lottie/padlock-unlock.json",
};

const SIZE_PX: Record<NonNullable<VaultAuthIllustrationProps["size"]>, number> = {
  xs: 84,
  sm: 96,
  md: 112,
  lg: 180,
};

export function VaultAuthIllustration({
  stage,
  pinFilled = 0,
  pinTotal = 6,
  variant = "login",
  size = "sm",
}: VaultAuthIllustrationProps) {
  const isSuccess = stage === "success";
  const isError = stage === "error";

  const speed =
    stage === "google"
      ? 1.35
      : stage === "email" || stage === "password" || stage === "pin"
        ? 1.15
        : 0.9;

  // Padlock starts visibly locked (~18%) and pops open (~85%) as digits fill
  const isScrubbedPin = variant === "pin-unlock" && !isSuccess;
  const ratio = Math.max(0, Math.min(1, pinFilled / Math.max(1, pinTotal)));
  const pinProgress = isScrubbedPin ? 0.18 + ratio * 0.67 : null;

  const animationUrl = isSuccess
    ? "/lottie/verified-check.json"
    : VARIANT_URL[variant];

  const sizePx = SIZE_PX[size];

  return (
    <div
      style={{ width: sizePx, height: sizePx }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden transition-transform duration-200 ${
        isError ? "animate-auth-shake" : ""
      }`}
    >
      <LottiePlayer
        animationUrl={animationUrl}
        loop={!isSuccess && !isScrubbedPin}
        speed={speed}
        progress={pinProgress}
        className="h-full w-full"
      />
    </div>
  );
}
