"use client";

import { useMemo, useState } from "react";
import {
  FileSpreadsheet,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  CLIENT_STATUSES,
  LOAN_TYPES,
  type Client,
  type ClientSortOption,
  type ClientStatus,
} from "@/lib/types";
import {
  filterAndSortClients,
  formatINR,
  getUniquePlaces,
} from "@/lib/format";

interface ClientsScreenProps {
  clients: Client[];
  loading: boolean;
  error: string | null;
  isOffline?: boolean;
  presetFilter?: {
    key: number;
    loanType?: string;
    status?: string;
    place?: string;
    disbursedMonth?: string;
    label?: string;
  } | null;
  onClearPresetFilter?: () => void;
  onOpenCsv?: () => void;
  onRetry: () => void;
  onSignOut: () => void;
  onSelectClient: (client: Client) => void;
  onAddClient: () => void;
  onEditClient: (client: Client) => void;
  onUpdateStatus?: (
    client: Client,
    nextStatus: ClientStatus,
  ) => Promise<string | null>;
}

export function ClientsScreen({
  clients,
  loading,
  error,
  isOffline = false,
  presetFilter,
  onClearPresetFilter,
  onOpenCsv,
  onRetry,
  onSignOut,
  onSelectClient,
  onAddClient,
  onEditClient,
  onUpdateStatus,
}: ClientsScreenProps) {
  const [query, setQuery] = useState("");
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [loanType, setLoanType] = useState(presetFilter?.loanType ?? "");
  const [status, setStatus] = useState(presetFilter?.status ?? "");
  const [place, setPlace] = useState(presetFilter?.place ?? "");
  const [disbursedMonth, setDisbursedMonth] = useState(
    presetFilter?.disbursedMonth ?? "",
  );
  const [sort, setSort] = useState<ClientSortOption>("newest");
  const [showFilters, setShowFilters] = useState(false);

  const places = useMemo(() => getUniquePlaces(clients), [clients]);

  const filtered = useMemo(
    () =>
      filterAndSortClients(clients, {
        query,
        loanType,
        status,
        place,
        disbursedMonth,
        sort,
      }),
    [clients, query, loanType, status, place, disbursedMonth, sort],
  );

  const totalAmount = useMemo(
    () => filtered.reduce((sum, c) => sum + Number(c.amount || 0), 0),
    [filtered],
  );

  const hasActiveFilters = Boolean(
    query || loanType || status || place || disbursedMonth,
  );

  function clearFilters() {
    setQuery("");
    setLoanType("");
    setStatus("");
    setPlace("");
    setDisbursedMonth("");
    setSort("newest");
    onClearPresetFilter?.();
  }

  async function handleInlineStatusChange(
    client: Client,
    nextStatus: ClientStatus,
  ) {
    if (!onUpdateStatus || nextStatus === client.status) return;
    setStatusError(null);
    setUpdatingStatusId(client.id);
    try {
      const err = await onUpdateStatus(client, nextStatus);
      if (err) setStatusError(err);
    } finally {
      setUpdatingStatusId(null);
    }
  }

  return (
    <div className="pb-28">
      <header className="-mx-3.5 mb-3 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-4 pb-4 pt-[calc(14px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold">Loan Client Book</h1>
            <div className="mt-0.5 text-3xl font-bold tabular-nums">
              {formatINR(totalAmount)}
            </div>
            <p className="text-sm opacity-90">
              {filtered.length} {filtered.length === 1 ? "client" : "clients"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenCsv && (
              <button
                type="button"
                onClick={onOpenCsv}
                aria-label="CSV Export and Import"
                className="flex min-h-[44px] items-center gap-1 rounded-[10px] border border-white/30 bg-black/15 px-2.5 py-2 text-sm font-medium text-[var(--on-brand)]"
              >
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-white/30 bg-black/15 px-3 py-2 text-sm font-medium text-[var(--on-brand)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mb-3 space-y-2.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]"
            />
            <input
              type="search"
              aria-label="Search clients"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, place or number"
              className="min-h-[46px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] py-2 pl-9 pr-3 text-base text-[var(--ink)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-label="Toggle filters"
            className={`flex min-h-[46px] min-w-[46px] items-center justify-center rounded-[10px] border px-3 text-sm font-medium ${
              showFilters || loanType || status || place
                ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]"
                : "border-[var(--line)] bg-[var(--card)] text-[var(--ink)]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {(disbursedMonth || loanType || status || place) && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--brand)] bg-[var(--card)] px-3 py-2 text-xs font-medium text-[var(--ink)]">
            <span className="truncate">
              Filtered:{" "}
              {[
                presetFilter?.label,
                !presetFilter?.label && loanType,
                !presetFilter?.label && status,
                !presetFilter?.label && place,
                !presetFilter?.label && disbursedMonth,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[36px] shrink-0 px-2 font-semibold text-[var(--brand)]"
            >
              Clear
            </button>
          </div>
        )}

        {showFilters && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] p-2.5">
            <select
              aria-label="Filter by loan type"
              value={loanType}
              onChange={(e) => setLoanType(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm text-[var(--ink)]"
            >
              <option value="">All loan types</option>
              {LOAN_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t} loan
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm text-[var(--ink)]"
            >
              <option value="">All statuses</option>
              {CLIENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by place"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm text-[var(--ink)]"
            >
              <option value="">All places</option>
              {places.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort clients"
              value={sort}
              onChange={(e) => setSort(e.target.value as ClientSortOption)}
              className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm text-[var(--ink)]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="amount_desc">Amount: high to low</option>
              <option value="amount_asc">Amount: low to high</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        )}
      </div>

      {statusError && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
        >
          Could not update status: {statusError}
        </p>
      )}

      {loading ? (
        <div className="space-y-2.5" aria-busy="true" aria-label="Loading clients">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100"
        >
          <p className="font-medium">Could not load clients</p>
          <p className="mt-1 opacity-90">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--brand)] px-4 py-2 font-medium text-[var(--on-brand)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-6 text-center">
          <p className="text-base font-medium text-[var(--ink)]">
            {hasActiveFilters ? "No matching clients" : "No clients yet"}
          </p>
          <p className="mt-1 text-sm text-[var(--mute)]">
            {hasActiveFilters
              ? "Try clearing your search or filters."
              : "Tap Add client to save your first loan client."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-[44px] rounded-[10px] border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink)]"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddClient}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--on-brand)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add client
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => (
            <article
              key={c.id}
              className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectClient(c)}
                  className="min-w-0 flex-1 text-left"
                >
                  <h2 className="truncate text-base font-semibold text-[var(--ink)]">
                    {c.name}
                  </h2>
                  <p className="text-sm text-[var(--mute)]">
                    {c.loan_type} loan · {c.place}
                  </p>
                  <div className="mt-1.5 text-sm text-[var(--mute)]">
                    <span>{c.mobile}</span>
                    {c.alt_contact ? <span> · alt {c.alt_contact}</span> : null}
                    {c.next_follow_up ? (
                      <span> · Follow-up {c.next_follow_up}</span>
                    ) : null}
                  </div>
                </button>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <div className="text-base font-bold tabular-nums text-[var(--ink)]">
                    {formatINR(c.amount)}
                  </div>
                  {onUpdateStatus ? (
                    <select
                      aria-label={`Status for ${c.name}`}
                      disabled={isOffline || updatingStatusId === c.id}
                      value={c.status}
                      onChange={(e) =>
                        void handleInlineStatusChange(
                          c,
                          e.target.value as ClientStatus,
                        )
                      }
                      className="min-h-[34px] rounded-full border border-[var(--brand)] bg-[var(--card)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink)] disabled:opacity-50"
                    >
                      {CLIENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="inline-block rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-medium text-[var(--ink)]">
                      {c.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <a
                  href={`tel:${c.mobile}`}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm font-medium text-[var(--ink)]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/91${c.mobile}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm font-medium text-[var(--ink)]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => onEditClient(c)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-2 text-sm font-medium text-[var(--ink)] disabled:opacity-50"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={isOffline}
        onClick={onAddClient}
        className="fixed bottom-[calc(68px+env(safe-area-inset-bottom))] right-4 z-20 flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--brand)] px-5 font-semibold text-[var(--on-brand)] shadow-lg disabled:opacity-50"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        <span>Add client</span>
      </button>
    </div>
  );
}
