import { describe, expect, it } from "vitest";
import {
  getAmountByLoanType,
  getClientsByStatus,
  getMonthlyDisbursed,
  getTopPlaces,
} from "../charts";
import type { Client } from "../types";

function makeClient(overrides: Partial<Client>): Client {
  return {
    id: "1",
    owner: "u1",
    name: "Test",
    loan_type: "Personal",
    amount: 100000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Chennai",
    status: "Lead",
    status_changed_at: "2026-12-10T10:00:00",
    next_follow_up: null,
    notes: null,
    created_at: "2026-12-01T10:00:00",
    ...overrides,
  };
}

describe("chart helpers", () => {
  const ref = new Date(2026, 11, 22); // Dec 2026
  const clients: Client[] = [
    makeClient({
      id: "1",
      loan_type: "Home",
      amount: 1200000,
      status: "Disbursed",
      status_changed_at: "2026-12-05T10:00:00",
      place: "Madurai",
    }),
    makeClient({
      id: "2",
      loan_type: "Property",
      amount: 300000,
      status: "Disbursed",
      status_changed_at: "2026-10-15T10:00:00",
      place: "Madurai",
    }),
    makeClient({
      id: "3",
      loan_type: "Home",
      amount: 800000,
      status: "Lead",
      place: "Trichy",
    }),
  ];

  it("aggregates amount by loan type for Home and Property only", () => {
    expect(getAmountByLoanType(clients)).toEqual([
      { name: "Home", value: 2000000, count: 2 },
      { name: "Property", value: 300000, count: 1 },
    ]);
  });

  it("aggregates clients by status in pipeline order", () => {
    const res = getClientsByStatus(clients);
    expect(res[0]).toEqual({ status: "Lead", count: 1, amount: 800000 });
    expect(res.find((r) => r.status === "Disbursed")).toEqual({
      status: "Disbursed",
      count: 2,
      amount: 1500000,
    });
  });

  it("aggregates 6-month disbursed amounts", () => {
    const months = getMonthlyDisbursed(clients, ref);
    expect(months).toHaveLength(6);
    expect(months[3]).toMatchObject({ key: "2026-10", amount: 300000, count: 1 });
    expect(months[5]).toMatchObject({ key: "2026-12", amount: 1200000, count: 1 });
  });

  it("aggregates top places by client count", () => {
    expect(getTopPlaces(clients)).toEqual([
      { place: "Madurai", count: 2, amount: 1500000 },
      { place: "Trichy", count: 1, amount: 800000 },
    ]);
  });
});
