import { describe, expect, it } from "vitest";
import { computeHomeMetrics, getLocalDateISO } from "../metrics";
import type { Client } from "../types";

function makeClient(overrides: Partial<Client>): Client {
  return {
    id: "1",
    owner: "u1",
    name: "Test Client",
    loan_type: "Personal",
    amount: 100000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Chennai",
    status: "Lead",
    status_changed_at: "2026-12-10T10:00:00Z",
    next_follow_up: null,
    notes: null,
    created_at: "2026-12-01T10:00:00Z",
    ...overrides,
  };
}

describe("computeHomeMetrics", () => {
  const refDate = new Date(2026, 11, 22, 14, 0, 0); // 2026-12-22 local

  it("formats local YYYY-MM-DD date", () => {
    expect(getLocalDateISO(refDate)).toBe("2026-12-22");
  });

  it("calculates pipeline value, disbursed this month, due today, and overdue", () => {
    const clients: Client[] = [
      makeClient({
        id: "1",
        name: "Lead Due Today",
        amount: 500000,
        status: "Lead",
        next_follow_up: "2026-12-22",
      }),
      makeClient({
        id: "2",
        name: "Applied Overdue",
        amount: 300000,
        status: "Applied",
        next_follow_up: "2026-12-20",
      }),
      makeClient({
        id: "3",
        name: "Disbursed Dec",
        amount: 1200000,
        status: "Disbursed",
        status_changed_at: "2026-12-15T09:00:00",
        next_follow_up: "2026-12-18",
      }),
      makeClient({
        id: "4",
        name: "Disbursed Nov",
        amount: 400000,
        status: "Disbursed",
        status_changed_at: "2026-11-28T09:00:00",
      }),
      makeClient({
        id: "5",
        name: "Rejected",
        amount: 200000,
        status: "Rejected",
        next_follow_up: "2026-12-19",
      }),
    ];

    const metrics = computeHomeMetrics(clients, refDate);
    expect(metrics.totalClients).toBe(5);
    expect(metrics.pipelineValue).toBe(800000);
    expect(metrics.disbursedThisMonth).toBe(1200000);
    expect(metrics.dueToday.map((c) => c.id)).toEqual(["1"]);
    expect(metrics.overdue.map((c) => c.id)).toEqual(["2"]);
  });
});
