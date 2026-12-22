import type { Client } from "./types";

export function getLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSameLocalMonth(
  timestamp: string,
  reference: Date = new Date(),
): boolean {
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return false;
  return (
    parsed.getFullYear() === reference.getFullYear() &&
    parsed.getMonth() === reference.getMonth()
  );
}

export interface HomeMetrics {
  totalClients: number;
  pipelineValue: number;
  disbursedThisMonth: number;
  dueToday: Client[];
  overdue: Client[];
}

export function computeHomeMetrics(
  clients: Client[],
  reference: Date = new Date(),
): HomeMetrics {
  const today = getLocalDateISO(reference);
  let pipelineValue = 0;
  let disbursedThisMonth = 0;
  const dueToday: Client[] = [];
  const overdue: Client[] = [];

  for (const client of clients) {
    const amount = Number(client.amount || 0);

    if (client.status !== "Disbursed" && client.status !== "Rejected") {
      pipelineValue += amount;
    }

    if (
      client.status === "Disbursed" &&
      isSameLocalMonth(client.status_changed_at, reference)
    ) {
      disbursedThisMonth += amount;
    }

    if (
      client.next_follow_up &&
      client.status !== "Disbursed" &&
      client.status !== "Rejected"
    ) {
      if (client.next_follow_up === today) {
        dueToday.push(client);
      } else if (client.next_follow_up < today) {
        overdue.push(client);
      }
    }
  }

  overdue.sort((a, b) =>
    (a.next_follow_up ?? "").localeCompare(b.next_follow_up ?? ""),
  );
  dueToday.sort((a, b) => a.name.localeCompare(b.name, "en-IN"));

  return {
    totalClients: clients.length,
    pipelineValue,
    disbursedThisMonth,
    dueToday,
    overdue,
  };
}
