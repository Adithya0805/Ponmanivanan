"use client";

import { useState, type ChangeEvent } from "react";
import { Download, Upload, X } from "lucide-react";
import type { Client, ClientInput } from "@/lib/types";
import {
  exportClientsToCsv,
  parseAndValidateClientsCsv,
  type CsvImportResult,
} from "@/lib/csv";
import { formatINR } from "@/lib/format";

interface CsvModalProps {
  clients: Client[];
  isOffline: boolean;
  onClose: () => void;
  onExportActivities: () => Promise<string | null>;
  onImportClients: (rows: ClientInput[]) => Promise<string | null>;
}

function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function CsvModal({
  clients,
  isOffline,
  onClose,
  onExportActivities,
  onImportClients,
}: CsvModalProps) {
  const [importResult, setImportResult] = useState<CsvImportResult | null>(
    null,
  );
  const [importing, setImporting] = useState(false);
  const [exportingActivities, setExportingActivities] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleExportClients() {
    setError(null);
    const csv = exportClientsToCsv(clients);
    downloadCsvFile("clients-export.csv", csv);
    setMessage(`Exported ${clients.length} clients.`);
  }

  async function handleExportActivities() {
    setError(null);
    setMessage(null);
    setExportingActivities(true);
    try {
      const csv = await onExportActivities();
      if (csv === null) {
        setError("Could not export activities.");
        return;
      }
      downloadCsvFile("activities-export.csv", csv);
      setMessage("Exported activities CSV.");
    } finally {
      setExportingActivities(false);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setMessage(null);
    const file = e.target.files?.[0];
    if (!file) {
      setImportResult(null);
      return;
    }
    const text = await file.text();
    setImportResult(parseAndValidateClientsCsv(text));
  }

  async function handleConfirmImport() {
    if (!importResult || importResult.validRows.length === 0) return;
    setError(null);
    setImporting(true);
    try {
      const err = await onImportClients(importResult.validRows);
      if (err) {
        setError(err);
      } else {
        setMessage(`Imported ${importResult.validRows.length} clients.`);
        setImportResult(null);
      }
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-2xl border border-[var(--line)] bg-[var(--card)] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-[var(--ink)] sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="csv-modal-title" className="text-lg font-semibold">
            CSV Export & Import
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV menu"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-[var(--line)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-[var(--line)] p-3.5">
            <h3 className="text-sm font-semibold">Export all data</h3>
            <p className="mt-1 text-xs text-[var(--mute)]">
              Cells are sanitized against spreadsheet formula injection.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportClients}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--brand)] px-3 text-sm font-semibold text-[var(--on-brand)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Clients CSV</span>
              </button>
              <button
                type="button"
                disabled={isOffline || exportingActivities}
                onClick={() => void handleExportActivities()}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--line)] px-3 text-sm font-medium text-[var(--ink)] disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {exportingActivities ? "Exporting..." : "Activities CSV"}
                </span>
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-[var(--line)] p-3.5">
            <h3 className="text-sm font-semibold">Import clients CSV</h3>
            <p className="mt-1 text-xs text-[var(--mute)]">
              Required columns: name, mobile, amount, place. Optional:
              loan_type, alt_contact, status, next_follow_up, notes.
            </p>

            <label className="mt-3 flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--line)] px-3 text-sm font-medium">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Choose CSV file</span>
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={isOffline}
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>

            {isOffline && (
              <p className="mt-2 text-xs text-[var(--mute)]">
                CSV import is disabled while offline.
              </p>
            )}

            {importResult && (
              <div className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>Valid rows: {importResult.validRows.length}</span>
                  <span>Errors: {importResult.errors.length}</span>
                </div>

                {importResult.errors.length > 0 && (
                  <ul className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-red-300 bg-red-50 p-2 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100">
                    {importResult.errors.map((err) => (
                      <li key={`${err.rowNumber}-${err.message}`}>
                        Row {err.rowNumber}: {err.message}
                      </li>
                    ))}
                  </ul>
                )}

                {importResult.validRows.length > 0 && (
                  <div className="space-y-2">
                    <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--line)] p-2 text-xs">
                      {importResult.validRows.slice(0, 5).map((r, i) => (
                        <div
                          key={`${r.mobile}-${i}`}
                          className="flex justify-between gap-2 border-b border-[var(--line)] py-1 last:border-0"
                        >
                          <span className="truncate font-medium">
                            {r.name} ({r.mobile})
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatINR(r.amount)}
                          </span>
                        </div>
                      ))}
                      {importResult.validRows.length > 5 && (
                        <p className="pt-1 text-[var(--mute)]">
                          +{importResult.validRows.length - 5} more rows
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isOffline || importing}
                      onClick={() => void handleConfirmImport()}
                      className="min-h-[46px] w-full rounded-[10px] bg-[var(--brand)] px-4 text-sm font-semibold text-[var(--on-brand)] disabled:opacity-50"
                    >
                      {importing
                        ? "Importing..."
                        : `Import ${importResult.validRows.length} valid rows`}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {message && (
            <p
              role="status"
              className="rounded-lg border border-[var(--brand)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              {message}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
