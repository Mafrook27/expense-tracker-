"use client";

import React, { useEffect, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  HiAcademicCap,
  HiFlag,
  HiGlobeAlt,
  HiHomeModern,
  HiOutlineAcademicCap,
  HiOutlineFlag,
  HiOutlineGlobeAlt,
  HiOutlineHomeModern,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineTruck,
  HiShieldCheck,
  HiSparkles,
  HiTruck,
} from "react-icons/hi2";
import { X } from "lucide-react";
import { toast } from "sonner";
import { SwapIcon } from "@/shared/ui/swap-icon";
import { ModalPortal } from "@/shared/ui/modal-portal";
import type { GoalCategory, GoalItem } from "@/features/goals/types";

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  editing?: GoalItem | null;
  onSaved: () => void;
}

export const GOAL_CATEGORY_CONFIG: Record<
  GoalCategory,
  { label: string; color: string; outline: IconType; solid: IconType }
> = {
  EMERGENCY: {
    label: "Emergency",
    color: "#246141",
    outline: HiOutlineShieldCheck,
    solid: HiShieldCheck,
  },
  HOME: {
    label: "Home",
    color: "#B7791F",
    outline: HiOutlineHomeModern,
    solid: HiHomeModern,
  },
  RETIREMENT: {
    label: "Retirement / FI",
    color: "#1E4D8C",
    outline: HiOutlineSparkles,
    solid: HiSparkles,
  },
  TRAVEL: {
    label: "Travel",
    color: "#0369A1",
    outline: HiOutlineGlobeAlt,
    solid: HiGlobeAlt,
  },
  EDUCATION: {
    label: "Education",
    color: "#5B4A8A",
    outline: HiOutlineAcademicCap,
    solid: HiAcademicCap,
  },
  VEHICLE: {
    label: "Vehicle",
    color: "#C2593F",
    outline: HiOutlineTruck,
    solid: HiTruck,
  },
  GENERAL: {
    label: "General",
    color: "#475569",
    outline: HiOutlineFlag,
    solid: HiFlag,
  },
};

const GOAL_CATEGORIES = Object.entries(GOAL_CATEGORY_CONFIG) as [
  GoalCategory,
  (typeof GOAL_CATEGORY_CONFIG)[GoalCategory],
][];

function defaultTargetMonth(): string {
  const now = new Date();
  now.setFullYear(now.getFullYear() + 2);
  return now.toISOString().slice(0, 7);
}

export function GoalModal(props: GoalModalProps) {
  if (!props.open) return null;
  return <GoalModalForm key={props.editing?.id ?? "new-goal"} {...props} />;
}

function GoalModalForm({ onClose, editing, onSaved }: GoalModalProps) {
  const nameRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<GoalCategory>(
    editing?.category ?? "EMERGENCY"
  );
  const [name, setName] = useState(editing?.name ?? "");
  const [targetAmount, setTargetAmount] = useState(
    editing ? String(editing.targetAmount) : ""
  );
  const [currentAmount, setCurrentAmount] = useState(
    editing ? String(editing.currentAmount) : "0"
  );
  const [monthlyContribution, setMonthlyContribution] = useState(
    editing ? String(editing.monthlyContribution) : "10000"
  );
  const [targetDate, setTargetDate] = useState(
    editing?.targetDate ?? defaultTargetMonth()
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const activeCfg = GOAL_CATEGORY_CONFIG[category];
  const HeaderIcon = activeCfg.solid;

  const targetNum = Number(targetAmount);
  const currentNum = Number(currentAmount);
  const progressPct =
    Number.isFinite(targetNum) && targetNum > 0 && Number.isFinite(currentNum)
      ? Math.min(100, Math.max(0, (currentNum / targetNum) * 100))
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const monthlyNum = Number(monthlyContribution);
    if (!name.trim()) {
      toast.error("Enter a goal name");
      nameRef.current?.focus();
      return;
    }
    if (!Number.isFinite(targetNum) || targetNum <= 0) {
      toast.error("Target corpus must be positive");
      return;
    }
    if (!Number.isFinite(currentNum) || currentNum < 0) {
      toast.error("Saved amount cannot be negative");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        targetAmount: targetNum,
        currentAmount: currentNum,
        monthlyContribution: Number.isFinite(monthlyNum) ? Math.max(0, monthlyNum) : 0,
        targetDate,
        notes: notes.trim() ? notes.trim() : null,
      };
      const url = editing ? `/api/goals/${editing.id}` : "/api/goals";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save goal");

      toast.success(editing ? "Goal updated" : "Goal added");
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
        aria-labelledby="goal-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl sm:max-h-[90dvh] sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: activeCfg.color }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
            >
              <HeaderIcon className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2
                id="goal-modal-title"
                className="font-display text-2xl tracking-tight text-[var(--foreground)]"
              >
                {editing ? "Edit Goal" : "New Financial Goal"}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Track target corpus, saved progress, and monthly pace.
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
          <div className="flex flex-wrap gap-1.5">
            {GOAL_CATEGORIES.map(([key, cfg]) => {
              const active = category === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  className={`group inline-flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1.5 text-xs font-medium transition-all active:scale-[0.97] ${
                    active
                      ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-2xs"
                      : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--secondary)]"
                  }`}
                >
                  <span
                    style={{ backgroundColor: cfg.color }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                  >
                    <SwapIcon
                      outline={cfg.outline}
                      solid={cfg.solid}
                      active={active}
                      className="h-3 w-3"
                    />
                  </span>
                  <span>{cfg.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--primary)]/30 bg-[var(--accent)]/40">
            <div className="grid grid-cols-1 divide-y divide-[var(--border)]/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <label className="block px-4 py-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Target Corpus (INR)
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-display text-2xl leading-none text-[var(--primary)]">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="1"
                    required
                    placeholder="500000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </label>

              <label className="block px-4 py-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Saved So Far (INR)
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
                    placeholder="100000"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="no-spinner w-full bg-transparent text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]/40 outline-none"
                  />
                </div>
              </label>
            </div>

            {targetNum > 0 ? (
              <div className="border-t border-[var(--border)]/70 px-4 py-2">
                <div className="mb-1 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-[var(--muted-foreground)]">Funded</span>
                  <span className="font-semibold text-[var(--primary)]">
                    {progressPct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--secondary)]">
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  />
                </div>
              </div>
            ) : null}
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Goal Name
            <input
              ref={nameRef}
              type="text"
              required
              autoFocus
              placeholder="e.g., 6-Month Emergency Fund or Europe Trip"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2.5 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Monthly Contribution (INR)
              <input
                type="number"
                step="any"
                min="0"
                required
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(e.target.value)}
                className="no-spinner mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-semibold tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Target Month
              <input
                type="month"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-xs font-medium tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          <label className="block text-xs font-medium text-[var(--muted-foreground)]">
            Notes (optional)
            <input
              type="text"
              maxLength={300}
              placeholder="e.g., Parked in Liquid BeES or Index SIP"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--input)] bg-[var(--background)] px-3.5 py-2 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
            />
          </label>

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
                {submitting ? "Saving..." : editing ? "Save Changes" : "Add Goal"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}
