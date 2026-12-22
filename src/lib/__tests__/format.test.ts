import { describe, expect, it } from "vitest";
import {
  filterAndSortClients,
  findDuplicateMobileClients,
  formatINR,
  getUniquePlaces,
} from "../format";
import type { Client } from "../types";

const sampleClients: Client[] = [
  {
    id: "1",
    owner: "u1",
    name: "Arun Kumar",
    loan_type: "Home",
    amount: 1250000,
    mobile: "9876543210",
    alt_contact: null,
    place: "Madurai",
    status: "Lead",
    status_changed_at: "2026-12-01T10:00:00Z",
    next_follow_up: null,
    notes: null,
    created_at: "2026-12-01T10:00:00Z",
  },
  {
    id: "2",
    owner: "u1",
    name: "Meena Devi",
    loan_type: "Gold",
    amount: 250000,
    mobile: "9123456789",
    alt_contact: "9000011111",
    place: "Trichy",
    status: "Approved",
    status_changed_at: "2026-12-05T10:00:00Z",
    next_follow_up: "2026-12-25",
    notes: "Call in evening",
    created_at: "2026-12-05T10:00:00Z",
  },
];

describe("formatINR", () => {
  it("formats numbers in Indian numbering system", () => {
    expect(formatINR(1250000)).toBe("₹12,50,000");
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(null)).toBe("₹0");
  });
});

describe("findDuplicateMobileClients", () => {
  it("finds matching 10-digit mobile numbers and respects excludeId", () => {
    expect(findDuplicateMobileClients(sampleClients, "9876543210")).toHaveLength(
      1,
    );
    expect(
      findDuplicateMobileClients(sampleClients, "9876543210", "1"),
    ).toHaveLength(0);
    expect(findDuplicateMobileClients(sampleClients, "98765")).toHaveLength(0);
  });
});

describe("filterAndSortClients", () => {
  it("filters by search query, loanType, status, and place", () => {
    expect(
      filterAndSortClients(sampleClients, {
        query: "9000011111",
        loanType: "",
        status: "",
        place: "",
        sort: "newest",
      }).map((c) => c.id),
    ).toEqual(["2"]);

    expect(
      filterAndSortClients(sampleClients, {
        query: "",
        loanType: "Home",
        status: "Lead",
        place: "Madurai",
        sort: "newest",
      }).map((c) => c.id),
    ).toEqual(["1"]);
  });

  it("sorts by amount descending and name ascending", () => {
    expect(
      filterAndSortClients(sampleClients, {
        query: "",
        loanType: "",
        status: "",
        place: "",
        sort: "amount_desc",
      }).map((c) => c.id),
    ).toEqual(["1", "2"]);

    expect(
      filterAndSortClients(sampleClients, {
        query: "",
        loanType: "",
        status: "",
        place: "",
        sort: "name_asc",
      }).map((c) => c.name),
    ).toEqual(["Arun Kumar", "Meena Devi"]);
  });

  it("extracts unique sorted places", () => {
    expect(getUniquePlaces(sampleClients)).toEqual(["Madurai", "Trichy"]);
  });
});
