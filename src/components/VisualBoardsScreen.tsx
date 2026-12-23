"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LogOut, RefreshCw } from "lucide-react";
import type { Client, ClientStatus } from "@/lib/types";
import { formatINR } from "@/lib/format";
import {
  getAmountByLoanType,
  getClientsByStatus,
  getMonthlyDisbursed,
  getTopPlaces,
} from "@/lib/charts";

export interface ChartClientFilter {
  loanType?: string;
  status?: ClientStatus;
  place?: string;
  disbursedMonth?: string;
  label: string;
}

interface VisualBoardsScreenProps {
  clients: Client[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSignOut: () => void;
  onSelectFilter: (filter: ChartClientFilter) => void;
  onGoToClients: () => void;
}

const PALETTE = [
  "#0b5d4b",
  "#e3a81c",
  "#2f9c80",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#f97316",
  "#64748b",
];

export function VisualBoardsScreen({
  clients,
  loading,
  error,
  onRetry,
  onSignOut,
  onSelectFilter,
  onGoToClients,
}: VisualBoardsScreenProps) {
  const byLoanType = useMemo(() => getAmountByLoanType(clients), [clients]);
  const byStatus = useMemo(() => getClientsByStatus(clients), [clients]);
  const monthlyDisbursed = useMemo(
    () => getMonthlyDisbursed(clients),
    [clients],
  );
  const topPlaces = useMemo(() => getTopPlaces(clients), [clients]);

  return (
    <div className="pb-24">
      <header className="-mx-3.5 mb-3 border-b-4 border-[var(--gold)] bg-[var(--brand)] px-4 pb-4 pt-[calc(14px+env(safe-area-inset-top))] text-[var(--on-brand)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold">Visual Boards</h1>
            <p className="text-sm opacity-90">
              Tap any chart item to view matching clients
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-white/30 bg-black/15 px-3 py-2 text-sm font-medium text-[var(--on-brand)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {loading ? (
        <div
          className="space-y-3"
          aria-busy="true"
          aria-label="Loading visual boards"
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-xl border border-[var(--line)] bg-[var(--card)]"
            />
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100"
        >
          <p className="font-medium">Could not load visual boards</p>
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
            No data to chart yet
          </p>
          <p className="mt-1 text-sm text-[var(--mute)]">
            Add clients to see loan, status, monthly, and place charts.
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
          {/* 1. Amount by loan type (donut) */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <h2 className="mb-2 text-sm font-semibold text-[var(--ink)]">
              Amount by loan type
            </h2>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={byLoanType}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={2}
                    onClick={(entry: { name?: string }) => {
                      if (entry?.name) {
                        onSelectFilter({
                          loanType: entry.name,
                          label: `${entry.name} loans`,
                        });
                      }
                    }}
                  >
                    {byLoanType.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PALETTE[idx % PALETTE.length]}
                        className="cursor-pointer"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatINR(Number(value ?? 0))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {byLoanType.map((item, idx) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    onSelectFilter({
                      loanType: item.name,
                      label: `${item.name} loans`,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: PALETTE[idx % PALETTE.length] }}
                    aria-hidden="true"
                  />
                  <span>
                    {item.name} loan: {formatINR(item.value)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Clients by status (funnel bars) */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <h2 className="mb-2 text-sm font-semibold text-[var(--ink)]">
              Clients by status
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byStatus}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                >
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="status"
                    width={78}
                    tick={{ fontSize: 12, fill: "currentColor" }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value} clients`, "Count"]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#0b5d4b"
                    radius={[0, 6, 6, 0]}
                    onClick={(entry) => {
                      const st = (entry as unknown as { status?: ClientStatus })
                        ?.status;
                      if (st) {
                        onSelectFilter({
                          status: st,
                          label: `Status: ${st}`,
                        });
                      }
                    }}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {byStatus
                .filter((s) => s.count > 0)
                .map((item) => (
                  <button
                    key={item.status}
                    type="button"
                    onClick={() =>
                      onSelectFilter({
                        status: item.status,
                        label: `Status: ${item.status}`,
                      })
                    }
                    className="min-h-[44px] rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                  >
                    {item.status} ({item.count})
                  </button>
                ))}
            </div>
          </section>

          {/* 3. Monthly disbursed (6-month bars) */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <h2 className="mb-2 text-sm font-semibold text-[var(--ink)]">
              Monthly disbursed (last 6 months)
            </h2>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyDisbursed}
                  margin={{ top: 8, right: 8, left: 8, bottom: 4 }}
                >
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "currentColor" }}
                  />
                  <YAxis hide />
                  <Tooltip
                    formatter={(value) => [
                      formatINR(Number(value ?? 0)),
                      "Disbursed",
                    ]}
                  />
                  <Bar
                    dataKey="amount"
                    fill="#e3a81c"
                    radius={[6, 6, 0, 0]}
                    onClick={(entry) => {
                      const item = entry as unknown as {
                        key?: string;
                        label?: string;
                      };
                      if (item?.key) {
                        onSelectFilter({
                          status: "Disbursed",
                          disbursedMonth: item.key,
                          label: `Disbursed in ${item.label}`,
                        });
                      }
                    }}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {monthlyDisbursed
                .filter((m) => m.amount > 0)
                .map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() =>
                      onSelectFilter({
                        status: "Disbursed",
                        disbursedMonth: m.key,
                        label: `Disbursed in ${m.label}`,
                      })
                    }
                    className="min-h-[44px] rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                  >
                    {m.label}: {formatINR(m.amount)}
                  </button>
                ))}
            </div>
          </section>

          {/* 4. Top places (horizontal bars) */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5">
            <h2 className="mb-2 text-sm font-semibold text-[var(--ink)]">
              Top places
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topPlaces}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                >
                  <XAxis type="number" allowDecimals={false} hide />
                  <YAxis
                    type="category"
                    dataKey="place"
                    width={84}
                    tick={{ fontSize: 12, fill: "currentColor" }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value} clients`, "Clients"]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#2f9c80"
                    radius={[0, 6, 6, 0]}
                    onClick={(entry) => {
                      const pl = (entry as unknown as { place?: string })
                        ?.place;
                      if (pl) {
                        onSelectFilter({
                          place: pl,
                          label: `Place: ${pl}`,
                        });
                      }
                    }}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {topPlaces.map((p) => (
                <button
                  key={p.place}
                  type="button"
                  onClick={() =>
                    onSelectFilter({
                      place: p.place,
                      label: `Place: ${p.place}`,
                    })
                  }
                  className="min-h-[44px] rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]"
                >
                  {p.place} ({p.count})
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
