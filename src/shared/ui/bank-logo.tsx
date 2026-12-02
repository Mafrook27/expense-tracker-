"use client";

import React, { useState } from "react";
import {
  HiOutlineArrowTrendingUp,
  HiOutlineBuildingLibrary,
  HiOutlineCreditCard,
  HiOutlineWallet,
} from "react-icons/hi2";
import {
  getBankLogoCandidates,
  resolveIndianBank,
} from "@/shared/data/indian-banks";
import { cn } from "@/shared/lib/cn";

type BadgeSize = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<BadgeSize, { box: string; img: string; icon: string }> = {
  sm: { box: "h-7 w-7 rounded-lg p-1", img: "h-5 w-5", icon: "h-3.5 w-3.5" },
  md: { box: "h-10 w-10 rounded-xl p-1.5", img: "h-7 w-7", icon: "h-4 w-4" },
  lg: { box: "h-12 w-12 rounded-xl p-2", img: "h-8 w-8", icon: "h-5 w-5" },
};

function FallbackAccountIcon({
  groupType,
  accentColor,
  sizeClass,
}: {
  groupType?: string;
  accentColor?: string;
  sizeClass: { box: string; icon: string };
}) {
  const color = accentColor || "#246141";
  const Icon =
    groupType === "BROKER"
      ? HiOutlineArrowTrendingUp
      : groupType === "CREDIT_CARD"
        ? HiOutlineCreditCard
        : groupType === "CASH"
          ? HiOutlineWallet
          : HiOutlineBuildingLibrary;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-black/5",
        sizeClass.box
      )}
      style={{
        backgroundColor: `${color}1A`,
        color,
      }}
    >
      <Icon className={sizeClass.icon} />
    </span>
  );
}

function BankLogoImage({
  slug,
  alt,
  sizeClass,
  groupType,
  accentColor,
}: {
  slug: string;
  alt: string;
  sizeClass: { box: string; img: string; icon: string };
  groupType?: string;
  accentColor?: string;
}) {
  const candidates = getBankLogoCandidates(slug);
  const [attempt, setAttempt] = useState(0);

  if (attempt >= candidates.length) {
    return (
      <FallbackAccountIcon
        groupType={groupType}
        accentColor={accentColor}
        sizeClass={sizeClass}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-[var(--border)] bg-white shadow-2xs",
        sizeClass.box
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={candidates[attempt]}
        alt={alt}
        loading="lazy"
        onError={() => setAttempt((prev) => prev + 1)}
        className={cn("object-contain", sizeClass.img)}
      />
    </span>
  );
}

export function BankLogoBadge({
  bankSlug,
  institution,
  groupType,
  accentColor,
  size = "md",
}: {
  bankSlug?: string | null;
  institution?: string | null;
  groupType?: string;
  accentColor?: string;
  size?: BadgeSize;
}) {
  const sizeClass = SIZE_CLASSES[size];
  const resolved = resolveIndianBank(bankSlug, institution);

  if (!resolved) {
    return (
      <FallbackAccountIcon
        groupType={groupType}
        accentColor={accentColor}
        sizeClass={sizeClass}
      />
    );
  }

  return (
    <BankLogoImage
      key={resolved.slug}
      slug={resolved.slug}
      alt={resolved.name}
      sizeClass={sizeClass}
      groupType={groupType}
      accentColor={resolved.brandColor ?? accentColor}
    />
  );
}
