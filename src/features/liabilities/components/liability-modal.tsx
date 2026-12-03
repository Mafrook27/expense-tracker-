"use client";

import React, { useEffect, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  HiAcademicCap,
  HiBriefcase,
  HiCreditCard,
  HiEllipsisHorizontalCircle,
  HiHomeModern,
  HiOutlineAcademicCap,
  HiOutlineBriefcase,
  HiOutlineCreditCard,
  HiOutlineEllipsisHorizontalCircle,
  HiOutlineHomeModern,
  HiOutlineSparkles,
  HiOutlineTruck,
  HiOutlineUser,
  HiOutlineUsers,
  HiSparkles,
  HiTruck,
  HiUser,
  HiUsers,
} from "react-icons/hi2";
import { X } from "lucide-react";
import { ModalPortal } from "@/shared/ui/modal-portal";
import { toast } from "sonner";
import { LIABILITY_TYPE_LABELS } from "@/shared/lib/format";
import { SwapIcon } from "@/shared/ui/swap-icon";
import type { LiabilityItem, LiabilityType } from "@/features/liabilities/types";

interface LiabilityModalProps {
  open: boolean;
  onClose: () => void;
  editing?: LiabilityItem | null;
  onSaved: () => void;
}

const LIABILITY_STYLE: Record<
  LiabilityType,
  { color: string; outline: IconType; solid: IconType }
> = {
  HOME_LOAN: {
    color: "#B7791F",
    outline: HiOutlineHomeModern,
    solid: HiHomeModern,
  },
  VEHICLE_LOAN: {
    color: "#1E4D8C",
    outline: HiOutlineTruck,
    solid: HiTruck,
  },
  PERSONAL_LOAN: {
    color: "#5B4A8A",
    outline: HiOutlineUser,
    solid: HiUser,
  },
  EDUCATION_LOAN: {
    color: "#0369A1",
    outline: HiOutlineAcademicCap,
    solid: HiAcademicCap,
  },
  CREDIT_CARD: {
    color: "#C2593F",
    outline: HiOutlineCreditCard,
    solid: HiCreditCard,
  },
  GOLD_LOAN: {
    color: "#D97706",
    outline: HiOutlineSparkles,
    solid: HiSparkles,
  },
  BUSINESS_LOAN: {
    color: "#246141",
    outline: HiOutlineBriefcase,
    solid: HiBriefcase,
  },
  FRIENDS_FAMILY: {
    color: "#0F766E",
    outline: HiOutlineUsers,
    solid: HiUsers,
  },
  OTHER: {
    color: "#475569",
    outline: HiOutlineEllipsisHorizontalCircle,
    solid: HiEllipsisHorizontalCircle,
  },
};

const TYPES = Object.entries(LIABILITY_TYPE_LABELS) as [LiabilityType, string][];

export function LiabilityModal(props: LiabilityModalProps) {
  if (!props.open) return null;
  return <LiabilityModalForm key={props.editing?.id ?? "new-liability"} {...props} />;
}

function LiabilityModalForm({ onClose, editing, onSaved }: LiabilityModalProps) {
  const nameRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<LiabilityType>(editing?.type ?? "HOME_LOAN");
  const [principalAmount, setPrincipalAmount] = useState(
    editing ? String(editing.principalAmount) : ""
  );
  const [outstandingBalance, setOutstandingBalance] = useState(
    editing ? String(editing.outstandingBalance) : ""
  );
  const [interestRate, setInterestRate] = useState(
    editing ? String(editing.interestRate) : "8.5"
  );
  const [emiAmount, setEmiAmount] = useState(
    editing ? String(editing.emiAmount) : "0"
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const activeStyle = LIABILITY_STYLE[type];
  const HeaderIcon = activeStyle.solid;

  const principalNum = Number(principalAmount);
  const outstandingNum = Number(outstandingBalance);
  const showPayoffBar =
    principalAmount.trim() !== "" &&
    outstandingBalance.trim() !== "" &&
    Number.isFinite(principalNum) &&
    principalNum > 0 &&
    Number.isFinite(outstandingNum) &&
    outstandingNum >= 0;
  const paidOffPct = showPayoffBar
    ? Math.min(100, Math.max(0, ((principalNum - outstandingNum) / principalNum) * 100))
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const apr = Number(interestRate);
    const emi = Number(emiAmount);
    if (!name.trim()) {
      toast.error("Enter a loan or liability name");
      nameRef.current?.focus();
      return;
    }
    if (
      !Number.isFinite(principalNum) ||
      principalNum < 0 ||
      !Number.isFinite(outstandingNum) ||
      outstandingNum < 0
    ) {
      toast.error("Enter valid non-negative loan amounts");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type,
        principalAmount: principalNum,
        outstandingBalance: outstandingNum,
        interestRate: Number.isFinite(apr) ? apr : 0,
        emiAmount: Number.isFinite(emi) ? emi : 0,
        currency: "INR",
      };
      const url = editing ? `/api/liabilities/${editing.id}` : "/api/liabilities";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save liability");

      toast.success(editing ? "Liability updated" : "Liability added");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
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
        aria-labelledby="lia-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:max-h-[90dvh] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: activeStyle.color }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-2xs transition-colors duration-200"
            >
              <HeaderIcon className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="lia-modal-title"
                className="font-display text-2xl tracking-tight text-[var(--foreground)]"
              >
                {editing ? "Edit Liability" : "Add Liability"}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Track principal, outstanding debt, APR, and EMI.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted-foreground)] transition-colors hover:bg-[var(--secondary)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Loan Type Pills */}
          <div className="flex flex-wrap gap-1.5">
            {TYPES.map(([key, label]) => {
              const active = type === key;
              const style = LIABILITY_STYLE[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  className={`group inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
                    active
                      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
                  }`}
                >
                  <span
                    style={{ backgroundColor: style.color }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                  >
                    <SwapIcon
                      outline={style.outline}
                      solid={style.solid}
                      active={active}
                      className="h-3 w-3"
                    />
                  </span>
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Dual Hero Debt Card */}
          <div className="rounded-2xl border border-[var(--terracotta)]/35 bg-[var(--terracotta-soft)]/45">
            <div className="grid grid-cols-1 divide-y divide-[var(--border)]/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <label className="block px-4 py-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Original Principal (INR)
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none text-[var(--muted-foreground)]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    placeholder="0"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </label>

              <label className="block px-4 py-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Outstanding (INR)
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none text-[var(--terracotta)]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    placeholder="0"
                    value={outstandingBalance}
                    onChange={(e) => setOutstandingBalance(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </label>
            </div>

            {showPayoffBar ? (
              <div className="border-t border-[var(--border)]/70 px-4 py-2">
                <div className="mb-1 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-[var(--muted-foreground)]">Paid Off</span>
                  <span className="font-semibold text-[var(--primary)]">
                    {paidOffPct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                  <div
                    style={{ width: `${paidOffPct}%` }}
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  />
                </div>
              </div>
            ) : null}
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Loan / Liability Name
            <input
              ref={nameRef}
              type="text"
              required
              autoFocus
              placeholder="e.g., HDFC Home Loan or Car Finance"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Interest Rate (% p.a.)
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="no-spinner mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-semibold tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Monthly EMI (INR)
              <input
                type="number"
                step="any"
                min="0"
                value={emiAmount}
                onChange={(e) => setEmiAmount(e.target.value)}
                className="no-spinner mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-semibold tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
            <span className="hidden text-[11px] text-[var(--muted-foreground)] sm:inline">
              Esc to close
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] shadow-xs transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : editing
                    ? "Save Changes"
                    : "Add Liability"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}
