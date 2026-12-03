"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ModalPortal } from "@/shared/ui/modal-portal";
import type { SnapshotItem } from "@/features/snapshots/types";

interface SnapshotModalProps {
  open: boolean;
  mode: "live" | "manual" | "edit";
  editing?: SnapshotItem | null;
  defaultAssets: number;
  defaultLiabilities: number;
  onClose: () => void;
  onSaved: () => void;
}

export function SnapshotModal(props: SnapshotModalProps) {
  if (!props.open) return null;
  const key = `${props.mode}-${props.editing?.id ?? "new"}`;
  return <SnapshotModalForm key={key} {...props} />;
}

function SnapshotModalForm({
  mode,
  editing,
  defaultAssets,
  defaultLiabilities,
  onClose,
  onSaved,
}: SnapshotModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(editing?.date ?? today);
  const [label, setLabel] = useState(editing?.label ?? "");
  const [totalAssets, setTotalAssets] = useState(
    String(editing?.totalAssets ?? defaultAssets)
  );
  const [totalLiabilities, setTotalLiabilities] = useState(
    String(editing?.totalLiabilities ?? defaultLiabilities)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let res: Response;
      if (mode === "edit" && editing) {
        res = await fetch(`/api/snapshots/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date,
            label: label.trim() ? label.trim() : null,
            totalAssets: Number(totalAssets),
            totalLiabilities: Number(totalLiabilities),
          }),
        });
      } else if (mode === "live") {
        res = await fetch("/api/snapshots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "live",
            label: label.trim() ? label.trim() : null,
          }),
        });
      } else {
        res = await fetch("/api/snapshots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "manual",
            date,
            label: label.trim() ? label.trim() : null,
            totalAssets: Number(totalAssets),
            totalLiabilities: Number(totalLiabilities),
          }),
        });
      }

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save snapshot");

      toast.success(mode === "edit" ? "Snapshot updated" : "Snapshot recorded");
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
        aria-labelledby="snap-modal-title"
      >
        <div className="surface-clay animate-modal-enter max-h-[88dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 id="snap-modal-title" className="font-display text-xl text-[var(--foreground)]">
            {mode === "edit"
              ? "Edit Snapshot"
              : mode === "live"
                ? "Capture Live Snapshot"
                : "Add Past Snapshot"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Date
              <input
                type="date"
                required
                disabled={mode === "live"}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)] disabled:opacity-60"
              />
            </label>

            <label className="block text-xs font-medium text-[var(--muted-foreground)]">
              Label (optional)
              <input
                type="text"
                placeholder="e.g., Year-end check"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
              />
            </label>
          </div>

          {mode !== "live" ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Total Assets (INR)
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={totalAssets}
                  onChange={(e) => setTotalAssets(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>
              <label className="block text-xs font-medium text-[var(--muted-foreground)]">
                Total Liabilities (INR)
                <input
                  type="number"
                  step="any"
                  min="0"
                  required
                  value={totalLiabilities}
                  onChange={(e) => setTotalLiabilities(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius)] border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm tabular-nums text-[var(--foreground)] outline-none focus:border-[var(--ring)]"
                />
              </label>
            </div>
          ) : (
            <p className="rounded-[var(--radius)] bg-[var(--secondary)] p-3 text-xs text-[var(--muted-foreground)]">
              Computes and records your live Assets, Accounts cash, and Liabilities from
              the database as of today.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[var(--radius)] border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[var(--radius)] bg-[var(--primary)] px-4 py-2 text-xs font-medium text-[var(--primary-foreground)] hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? "Saving..." : mode === "edit" ? "Save changes" : "Save Snapshot"}
            </button>
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
}
