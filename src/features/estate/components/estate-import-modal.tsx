"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { inputClass, labelClass } from "./estate-config";
import { EstateModalActions, EstateModalFrame, sendEstateRequest } from "./estate-modal-frame";

interface EstateImportModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function EstateImportModal(props: EstateImportModalProps) {
  if (!props.open) return null;
  return <EstateImportForm {...props} />;
}

function EstateImportForm({ onClose, onSaved }: EstateImportModalProps) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await file.text());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      toast.error("That is not valid JSON");
      return;
    }
    setSubmitting(true);
    try {
      const result = (await sendEstateRequest("/api/estate/import", "POST", parsed)) as {
        accounts?: number;
        entries?: number;
      };
      toast.success(`Imported ${result.accounts ?? 0} accounts and ${result.entries ?? 0} entries`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EstateModalFrame
      title="Import starting list"
      subtitle="One-time load from your private JSON file. Works only while the panel is empty."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className={labelClass}>
          Choose file
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFile(e.target.files?.[0])}
            className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--secondary)] file:px-3 file:py-1 file:text-xs`}
          />
        </label>
        <label className={labelClass}>
          …or paste the JSON
          <textarea
            rows={8}
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${inputClass} font-mono text-xs`}
          />
        </label>
        <EstateModalActions submitting={submitting} submitLabel="Import" onClose={onClose} />
      </form>
    </EstateModalFrame>
  );
}
