"use client";

import { useMemo } from "react";
import {
  CalendarClock,
  ChevronRight,
  LogOut,
  Moon,
  Phone,
  RefreshCw,
  Sun,
} from "lucide-react";
import type { Client } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { computeHomeMetrics } from "@/lib/metrics";

interface HomeScreenProps {
  clients: Client[];
  loading: boolean;
  error: string | null;
  theme?: "light" | "dark" | "system";
  onToggleTheme?: () => void;
  onRetry: () => void;
  onSignOut: () => void;
  onSelectClient: (client: Client) => void;
  onGoToClients: () => void;
}

export function HomeScreen({
  clients,
  loading,
  error,
  theme = "system",
  onToggleTheme,
  onRetry,
  onSignOut,
  onSelectClient,
  onGoToClients,
}: HomeScreenProps) {
  const metrics = useMemo(() => computeHomeMetrics(clients), [clients]);

  return (
    <div className="pb-24">
      <header className="-mx-3.5 mb-3 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-4 pb-4 pt-[calc(14px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold">Home Board</h1>
            <p className="text-sm opacity-90">Daily overview & follow-ups</p>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle light or dark mode"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border border-white/30 bg-black/15 text-[var(--on-brand)]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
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

      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading home board">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="h-24 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
            <div className="h-24 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
          </div>
          <div className="h-24 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
          <div className="h-32 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100"
        >
          <p className="font-medium">Could not load home board</p>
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
      ) : clients.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-6 text-center">
          <p className="text-base font-medium text-[var(--ink)]">
            No clients yet
          </p>
          <p className="mt-1 text-sm text-[var(--mute)]">
            Add your first client to see pipeline totals and follow-ups.
          </p>
          <button
            type="button"
            onClick={onGoToClients}
            className="mt-4 min-h-[44px] rounded-[10px] bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--on-brand)]"
          >
            Go to Clients
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
              <div className="text-xs font-medium text-[var(--mute)]">
                Total clients
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--ink)]">
                {metrics.totalClients}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
              <div className="text-xs font-medium text-[var(--mute)]">
                Pipeline value
              </div>
              <div className="mt-1 truncate text-xl font-bold tabular-nums text-[var(--ink)]">
                {formatINR(metrics.pipelineValue)}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <div className="text-xs font-medium text-[var(--mute)]">
              Disbursed this month
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--brand)]">
              {formatINR(metrics.disbursedThisMonth)}
            </div>
          </div>

          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <div className="mb-2.5 flex items-center gap-2">
              <CalendarClock
                className="h-4 w-4 text-[var(--brand)]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Follow-ups
              </h2>
            </div>

            {metrics.overdue.length === 0 && metrics.dueToday.length === 0 ? (
              <p className="text-sm text-[var(--mute)]">
                No follow-ups due today or overdue.
              </p>
            ) : (
              <div className="space-y-3">
                {metrics.overdue.length > 0 && (
                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--danger)]">
                      Overdue ({metrics.overdue.length})
                    </h3>
                    <div className="space-y-2">
                      {metrics.overdue.map((c) => (
                        <FollowUpRow
                          key={c.id}
                          client={c}
                          isOverdue
                          onSelect={onSelectClient}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {metrics.dueToday.length > 0 && (
                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                      Due today ({metrics.dueToday.length})
                    </h3>
                    <div className="space-y-2">
                      {metrics.dueToday.map((c) => (
                        <FollowUpRow
                          key={c.id}
                          client={c}
                          isOverdue={false}
                          onSelect={onSelectClient}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function FollowUpRow({
  client,
  isOverdue,
  onSelect,
}: {
  client: Client;
  isOverdue: boolean;
  onSelect: (client: Client) => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-[var(--line)] p-2.5">
      <button
        type="button"
        onClick={() => onSelect(client)}
        className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 text-left"
      >
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[var(--ink)]">
            {client.name}
          </div>
          <div className="truncate text-xs text-[var(--mute)]">
            {client.loan_type} · {formatINR(client.amount)}
          </div>
          <div
            className={`text-xs font-medium ${
              isOverdue ? "text-[var(--danger)]" : "text-[var(--brand)]"
            }`}
          >
            {isOverdue
              ? `Overdue: ${client.next_follow_up}`
              : "Due today"}
          </div>
        </div>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-[var(--mute)]"
          aria-hidden="true"
        />
      </button>

      <a
        href={`tel:${client.mobile}`}
        aria-label={`Call ${client.name}`}
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[10px] border border-[var(--line)] text-[var(--ink)]"
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}
