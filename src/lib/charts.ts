import {
  CLIENT_STATUSES,
  LOAN_TYPES,
  type Client,
  type ClientStatus,
} from "./types";

export interface LoanTypeChartItem {
  name: string;
  value: number;
  count: number;
}

export interface StatusChartItem {
  status: ClientStatus;
  count: number;
  amount: number;
}

export interface MonthlyDisbursedItem {
  key: string; // YYYY-MM
  label: string;
  amount: number;
  count: number;
}

export interface PlaceChartItem {
  place: string;
  count: number;
  amount: number;
}

export function getAmountByLoanType(clients: Client[]): LoanTypeChartItem[] {
  const map = new Map<string, { value: number; count: number }>();
  for (const t of LOAN_TYPES) {
    map.set(t, { value: 0, count: 0 });
  }
  for (const c of clients) {
    const key =
      c.loan_type === "Property"
        ? "Property"
        : c.loan_type === "Home"
          ? "Home"
          : null;
    if (!key) continue;
    const prev = map.get(key)!;
    prev.value += Number(c.amount || 0);
    prev.count += 1;
  }
  return LOAN_TYPES.map((name) => ({
    name,
    ...(map.get(name) ?? { value: 0, count: 0 }),
  }));
}

export function getClientsByStatus(clients: Client[]): StatusChartItem[] {
  const map = new Map<ClientStatus, { count: number; amount: number }>();
  for (const s of CLIENT_STATUSES) {
    map.set(s, { count: 0, amount: 0 });
  }
  for (const c of clients) {
    const bucket = map.get(c.status) ?? map.get("Lead")!;
    bucket.count += 1;
    bucket.amount += Number(c.amount || 0);
  }
  return CLIENT_STATUSES.map((status) => ({
    status,
    ...(map.get(status) ?? { count: 0, amount: 0 }),
  }));
}

export function getMonthlyDisbursed(
  clients: Client[],
  reference: Date = new Date(),
  monthsCount = 6,
): MonthlyDisbursedItem[] {
  const months: MonthlyDisbursedItem[] = [];
  const lookup = new Map<string, MonthlyDisbursedItem>();

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(reference.getFullYear(), reference.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", { month: "short" });
    const item: MonthlyDisbursedItem = { key, label, amount: 0, count: 0 };
    months.push(item);
    lookup.set(key, item);
  }

  for (const c of clients) {
    if (c.status !== "Disbursed") continue;
    const d = new Date(c.status_changed_at);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = lookup.get(key);
    if (bucket) {
      bucket.amount += Number(c.amount || 0);
      bucket.count += 1;
    }
  }

  return months;
}

export function getTopPlaces(clients: Client[], limit = 6): PlaceChartItem[] {
  const map = new Map<string, { count: number; amount: number }>();
  for (const c of clients) {
    const place = c.place.trim();
    if (!place) continue;
    const prev = map.get(place) ?? { count: 0, amount: 0 };
    prev.count += 1;
    prev.amount += Number(c.amount || 0);
    map.set(place, prev);
  }
  return Array.from(map.entries())
    .map(([place, data]) => ({ place, ...data }))
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
    .slice(0, limit);
}
