import type { Client, ClientSortOption } from "./types";

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function findDuplicateMobileClients(
  clients: Client[],
  mobile: string,
  excludeId?: string | null,
): Client[] {
  const clean = normalizeDigits(mobile);
  if (clean.length !== 10) return [];
  return clients.filter(
    (c) => c.id !== excludeId && normalizeDigits(c.mobile) === clean,
  );
}

export function filterAndSortClients(
  clients: Client[],
  options: {
    query: string;
    loanType: string;
    status: string;
    place: string;
    disbursedMonth?: string;
    sort: ClientSortOption;
  },
): Client[] {
  const q = options.query.trim().toLowerCase();
  const filtered = clients.filter((c) => {
    if (options.loanType && c.loan_type !== options.loanType) return false;
    if (options.status && c.status !== options.status) return false;
    if (options.place && c.place !== options.place) return false;
    if (options.disbursedMonth) {
      if (c.status !== "Disbursed") return false;
      const d = new Date(c.status_changed_at);
      if (Number.isNaN(d.getTime())) return false;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (key !== options.disbursedMonth) return false;
    }
    if (!q) return true;
    const haystack = [c.name, c.place, c.mobile, c.alt_contact ?? ""]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (options.sort) {
      case "oldest":
        return (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      case "amount_desc":
        return Number(b.amount) - Number(a.amount);
      case "amount_asc":
        return Number(a.amount) - Number(b.amount);
      case "name_asc":
        return a.name.localeCompare(b.name, "en-IN", { sensitivity: "base" });
      case "newest":
      default:
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }
  });
  return sorted;
}

export function getUniquePlaces(clients: Client[]): string[] {
  const set = new Set<string>();
  for (const c of clients) {
    const trimmed = c.place.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set).sort((a, b) =>
    a.localeCompare(b, "en-IN", { sensitivity: "base" }),
  );
}
