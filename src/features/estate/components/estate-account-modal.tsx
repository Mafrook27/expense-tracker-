"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import type {
  EstateAccountItem,
  EstateAccountStatus,
  EstateAmountStatus,
} from "@/features/estate/types";
import {
  ACCOUNT_STATUS_META,
  ACCOUNT_STATUS_OPTIONS,
  AMOUNT_STATUS_META,
  AMOUNT_STATUS_OPTIONS,
  inputClass,
  labelClass,
  segmentClass,
} from "./estate-config";
import { EstateModalActions, EstateModalFrame, sendEstateRequest } from "./estate-modal-frame";

interface EstateAccountModalProps {
  open: boolean;
  editing: EstateAccountItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EstateAccountModal(props: EstateAccountModalProps) {
  if (!props.open) return null;
  // Remount per record so form state starts fresh without setState-in-effect.
  return <EstateAccountForm key={props.editing?.id ?? "new-account"} {...props} />;
}

function EstateAccountForm({ editing, onClose, onSaved }: EstateAccountModalProps) {
  const [institution, setInstitution] = useState(editing?.institution ?? "");
  const [accountLabel, setAccountLabel] = useState(editing?.accountLabel ?? "");
  const [amountStatus, setAmountStatus] = useState<EstateAmountStatus>(
    editing?.amountStatus ?? "APPROX"
  );
  const [amount, setAmount] = useState(
    editing && editing.amountStatus !== "UNKNOWN" ? String(editing.expectedAmount) : ""
  );
  const [status, setStatus] = useState<EstateAccountStatus>(editing?.status ?? "PENDING");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = amountStatus === "UNKNOWN" ? 0 : Number(amount);
    if (!institution.trim()) {
      toast.error("Enter the bank name");
      return;
    }
    if (amountStatus !== "UNKNOWN" && (!Number.isFinite(amountNum) || amountNum < 0 || amount === "")) {
      toast.error("Enter the balance, or choose \"Not known\"");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        institution: institution.trim(),
        accountLabel: accountLabel.trim() || null,
        expectedAmount: amountNum,
        amountStatus,
        status,
        notes: notes.trim() || null,
      };
      await sendEstateRequest(
        editing ? `/api/estate/accounts/${editing.id}` : "/api/estate/accounts",
        editing ? "PATCH" : "POST",
        payload
      );
      toast.success(editing ? "Account updated" : "Account added");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EstateModalFrame
      title={editing ? "Edit account" : "Add account"}
      subtitle="A bank or post office account to recover."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Bank
            <input
              type="text"
              required
              autoFocus
              maxLength={80}
              placeholder="e.g., Indian Overseas Bank"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Account type (optional)
            <input
              type="text"
              maxLength={80}
              placeholder="e.g., NRI, Savings, SB"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <fieldset>
          <legend className={labelClass}>Balance</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {AMOUNT_STATUS_OPTIONS.map((key) => (
              <button
                key={key}
                type="button"
                title={AMOUNT_STATUS_META[key].hint}
                onClick={() => setAmountStatus(key)}
                className={segmentClass(amountStatus === key)}
              >
                {AMOUNT_STATUS_META[key].label}
              </button>
            ))}
          </div>
          <input
            type="number"
            step="any"
            min="0"
            inputMode="decimal"
            disabled={amountStatus === "UNKNOWN"}
            placeholder={amountStatus === "UNKNOWN" ? "Not known yet" : "Amount in ₹"}
            value={amountStatus === "UNKNOWN" ? "" : amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`no-spinner tabular-nums ${inputClass}`}
          />
        </fieldset>

        <fieldset>
          <legend className={labelClass}>Recovery status</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ACCOUNT_STATUS_OPTIONS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatus(key)}
                className={segmentClass(status === key)}
              >
                {ACCOUNT_STATUS_META[key].label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className={labelClass}>
          Notes (optional)
          <input
            type="text"
            maxLength={300}
            placeholder="e.g., Branch asked for legal heir certificate"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass}
          />
        </label>

        <EstateModalActions
          submitting={submitting}
          submitLabel={editing ? "Save changes" : "Add account"}
          onClose={onClose}
        />
      </form>
    </EstateModalFrame>
  );
}
