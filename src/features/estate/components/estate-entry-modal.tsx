"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import type {
  EstateAccountItem,
  EstateEntryItem,
  EstateEntryKind,
} from "@/features/estate/types";
import {
  ENTRY_KIND_META,
  ENTRY_KIND_OPTIONS,
  HOLDER_SUGGESTIONS,
  inputClass,
  labelClass,
  segmentClass,
} from "./estate-config";
import { EstateModalActions, EstateModalFrame, sendEstateRequest } from "./estate-modal-frame";

interface EstateEntryModalProps {
  open: boolean;
  editing: EstateEntryItem | null;
  defaultKind: EstateEntryKind;
  accounts: EstateAccountItem[];
  onClose: () => void;
  onSaved: () => void;
}

export function EstateEntryModal(props: EstateEntryModalProps) {
  if (!props.open) return null;
  return <EstateEntryForm key={props.editing?.id ?? `new-${props.defaultKind}`} {...props} />;
}

function EstateEntryForm({
  editing,
  defaultKind,
  accounts,
  onClose,
  onSaved,
}: EstateEntryModalProps) {
  const [kind, setKind] = useState<EstateEntryKind>(editing?.kind ?? defaultKind);
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [date, setDate] = useState(editing?.date ?? "");
  const [accountId, setAccountId] = useState(editing?.estateAccountId ?? "");
  const [party, setParty] = useState(editing?.party ?? "");
  const [holder, setHolder] = useState(editing?.holder ?? "");
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [submitting, setSubmitting] = useState(false);

  const meta = ENTRY_KIND_META[kind];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      toast.error("Enter an amount above zero");
      return;
    }
    if (kind === "WITHDRAWAL" && !accountId) {
      toast.error("Choose the bank account this was withdrawn from");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        kind,
        amount: amountNum,
        date: date || null,
        estateAccountId: accountId || null,
        party: party.trim() || null,
        holder: holder.trim() || null,
        notes: notes.trim() || null,
      };
      await sendEstateRequest(
        editing ? `/api/estate/entries/${editing.id}` : "/api/estate/entries",
        editing ? "PATCH" : "POST",
        payload
      );
      toast.success(editing ? "Entry updated" : "Entry added");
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
      title={editing ? "Edit entry" : "Add recovered amount"}
      subtitle="Money that has come back to the family."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {ENTRY_KIND_OPTIONS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              className={segmentClass(kind === key)}
            >
              {ENTRY_KIND_META[key].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Amount (₹)
            <input
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`no-spinner tabular-nums ${inputClass}`}
            />
          </label>
          <label className={labelClass}>
            Date (leave empty if not noted)
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`tabular-nums ${inputClass}`}
            />
          </label>
        </div>

        <label className={labelClass}>
          {kind === "WITHDRAWAL" ? "Withdrawn from" : "Linked account (optional)"}
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className={inputClass}
          >
            <option value="">{kind === "WITHDRAWAL" ? "Choose account" : "None"}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.accountLabel ? `${a.institution} · ${a.accountLabel}` : a.institution}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            {meta.partyLabel}
            <input
              type="text"
              maxLength={80}
              placeholder={meta.partyPlaceholder}
              value={party}
              onChange={(e) => setParty(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Money held by (optional)
            <input
              type="text"
              maxLength={80}
              list="estate-holder-suggestions"
              placeholder="Me, Mother, Sister…"
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              className={inputClass}
            />
            <datalist id="estate-holder-suggestions">
              {HOLDER_SUGGESTIONS.map((h) => (
                <option key={h} value={h} />
              ))}
            </datalist>
          </label>
        </div>

        <label className={labelClass}>
          Notes (optional)
          <input
            type="text"
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={inputClass}
          />
        </label>

        <EstateModalActions
          submitting={submitting}
          submitLabel={editing ? "Save changes" : "Add entry"}
          onClose={onClose}
        />
      </form>
    </EstateModalFrame>
  );
}
