"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Calendar, X } from "lucide-react";
import {
  CLIENT_STATUSES,
  LOAN_TYPES,
  type Client,
  type ClientInput,
  type ClientStatus,
} from "@/lib/types";
import { findDuplicateMobileClients, normalizeDigits } from "@/lib/format";

interface ClientFormModalProps {
  client: Client | null;
  existingClients: Client[];
  onClose: () => void;
  onSave: (input: ClientInput, clientId?: string) => Promise<string | null>;
  onDelete?: (client: Client) => void;
}

export function ClientFormModal({
  client,
  existingClients,
  onClose,
  onSave,
  onDelete,
}: ClientFormModalProps) {
  const [name, setName] = useState(client?.name ?? "");
  const [loanType, setLoanType] = useState(client?.loan_type ?? LOAN_TYPES[0]);
  const [amount, setAmount] = useState(
    client?.amount !== undefined ? String(client.amount) : "",
  );
  const [mobile, setMobile] = useState(client?.mobile ?? "");
  const [altContact, setAltContact] = useState(client?.alt_contact ?? "");
  const [place, setPlace] = useState(client?.place ?? "");
  const [status, setStatus] = useState<ClientStatus>(client?.status ?? "Lead");
  const [nextFollowUp, setNextFollowUp] = useState(
    client?.next_follow_up ?? "",
  );
  const [notes, setNotes] = useState(client?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  function openDatePicker() {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        input.focus();
      }
    } else {
      input.focus();
    }
  }

  const duplicates = findDuplicateMobileClients(
    existingClients,
    mobile,
    client?.id,
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const cleanMobile = normalizeDigits(mobile);
    if (cleanMobile.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      setError("Enter a valid loan amount of 0 or more.");
      return;
    }

    setSaving(true);
    try {
      const err = await onSave(
        {
          name: name.trim(),
          loan_type: loanType,
          amount: parsedAmount,
          mobile: cleanMobile,
          alt_contact: altContact.trim() || null,
          place: place.trim(),
          status,
          next_follow_up: nextFollowUp || null,
          notes: notes.trim() || null,
        },
        client?.id,
      );
      if (err) {
        setError(err);
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-2xl border border-[var(--line)] bg-[var(--card)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-[var(--ink)] sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="client-modal-title" className="text-lg font-semibold">
            {client ? "Edit client" : "Add client"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--line)] text-[var(--ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="client-name"
              className="mb-1 block text-sm font-medium"
            >
              Client name
            </label>
            <input
              id="client-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="client-loan-type"
                className="mb-1 block text-sm font-medium"
              >
                Loan type
              </label>
              <select
                id="client-loan-type"
                value={loanType}
                onChange={(e) => setLoanType(e.target.value)}
                className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2.5 py-2 text-base"
              >
                {LOAN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t} loan
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="client-status"
                className="mb-1 block text-sm font-medium"
              >
                Status
              </label>
              <select
                id="client-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
                className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2.5 py-2 text-base"
              >
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="client-amount"
              className="mb-1 block text-sm font-medium"
            >
              Loan amount (₹)
            </label>
            <input
              id="client-amount"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500000"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="client-mobile"
              className="mb-1 block text-sm font-medium"
            >
              Mobile (10 digits)
            </label>
            <input
              id="client-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={mobile}
              onChange={(e) =>
                setMobile(normalizeDigits(e.target.value).slice(0, 10))
              }
              placeholder="9876543210"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
            />
            {duplicates.length > 0 && (
              <div
                role="status"
                className="mt-2 flex items-start gap-2 rounded-lg bg-[var(--warn-bg)] px-3 py-2 text-sm text-[var(--warn-ink)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Duplicate mobile number: already used by{" "}
                  <strong>{duplicates.map((d) => d.name).join(", ")}</strong>.
                </span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="client-alt-contact"
              className="mb-1 block text-sm font-medium"
            >
              Alternate contact (optional)
            </label>
            <input
              id="client-alt-contact"
              type="tel"
              inputMode="tel"
              value={altContact}
              onChange={(e) => setAltContact(e.target.value)}
              placeholder="Optional phone number"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="client-place"
                className="mb-1 block text-sm font-medium"
              >
                Place
              </label>
              <input
                id="client-place"
                type="text"
                required
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder="Town or area"
                className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
              />
            </div>

            <div>
              <label
                htmlFor="client-followup"
                className="mb-1 block text-sm font-medium"
              >
                Next follow-up
              </label>
              <div className="relative flex items-center">
                <input
                  ref={dateInputRef}
                  id="client-followup"
                  type="date"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  onClick={openDatePicker}
                  className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] py-2 pl-2.5 pr-10 text-base"
                />
                <button
                  type="button"
                  onClick={openDatePicker}
                  aria-label="Open calendar picker"
                  className="absolute right-1 flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--brand)] hover:bg-black/5"
                >
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="client-notes"
              className="mb-1 block text-sm font-medium"
            >
              Notes (optional)
            </label>
            <textarea
              id="client-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Short note (never enter Aadhaar, PAN, or account numbers)"
              className="min-h-[68px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-base"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
            >
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-4 py-2 text-base font-medium text-[var(--ink)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] flex-1 rounded-[10px] bg-[var(--brand)] px-4 py-2 text-base font-semibold text-[var(--on-brand)] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save client"}
            </button>
          </div>

          {client && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(client)}
              className="min-h-[46px] w-full rounded-[10px] border border-red-300 bg-transparent px-4 py-2 text-base font-medium text-[var(--danger)] dark:border-red-900"
            >
              Delete client
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
