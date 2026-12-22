import { describe, expect, it } from "vitest";
import {
  exportClientsToCsv,
  parseAndValidateClientsCsv,
  sanitizeCsvCell,
} from "../csv";
import type { Client } from "../types";

describe("CSV utilities", () => {
  it("sanitizes formula injection prefixes", () => {
    expect(sanitizeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(sanitizeCsvCell("+123")).toBe("'+123");
    expect(sanitizeCsvCell("-100")).toBe("'-100");
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(sanitizeCsvCell("Hello, world")).toBe('"Hello, world"');
  });

  it("exports clients to CSV with sanitized cells", () => {
    const clients: Client[] = [
      {
        id: "1",
        owner: "u1",
        name: "=EvilName",
        loan_type: "Home",
        amount: 500000,
        mobile: "9876543210",
        alt_contact: null,
        place: "Madurai",
        status: "Lead",
        status_changed_at: "2026-12-01T00:00:00Z",
        next_follow_up: null,
        notes: "Line1, Line2",
        created_at: "2026-12-01T00:00:00Z",
      },
    ];

    const csv = exportClientsToCsv(clients);
    expect(csv).toContain("'=EvilName");
    expect(csv).toContain('"Line1, Line2"');
  });

  it("validates CSV import rows and reports row-level errors", () => {
    const input = [
      "name,loan_type,amount,mobile,place,status,next_follow_up",
      "Ramesh,Home,1250000,9876543210,Chennai,Lead,2026-12-30",
      "BadMobile,Gold,200000,12345,Salem,Lead,",
      "BadAmount,Personal,-50,9123456789,Trichy,Applied,",
      "BadStatus,Home,100000,9123456780,Erode,Unknown,",
    ].join("\n");

    const res = parseAndValidateClientsCsv(input);
    expect(res.validRows).toHaveLength(1);
    expect(res.validRows[0].name).toBe("Ramesh");
    expect(res.errors).toEqual([
      { rowNumber: 3, message: "Mobile must be 10 digits." },
      { rowNumber: 4, message: "Amount must be 0 or greater." },
      { rowNumber: 5, message: 'Invalid status "Unknown".' },
    ]);
  });
});
