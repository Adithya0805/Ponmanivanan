import {
  CLIENT_STATUSES,
  LOAN_TYPES,
  type Activity,
  type Client,
  type ClientInput,
  type ClientStatus,
} from "./types";
import { normalizeDigits } from "./format";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportClientsToCsv(clients: Client[]): string {
  const headers = [
    "name",
    "loan_type",
    "amount",
    "mobile",
    "alt_contact",
    "place",
    "status",
    "next_follow_up",
    "notes",
    "created_at",
  ];
  const rows = clients.map((c) =>
    [
      c.name,
      c.loan_type,
      c.amount,
      c.mobile,
      c.alt_contact ?? "",
      c.place,
      c.status,
      c.next_follow_up ?? "",
      c.notes ?? "",
      c.created_at,
    ]
      .map(sanitizeCsvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\r\n");
}

export function exportActivitiesToCsv(
  activities: Activity[],
  clientsById: Map<string, Client>,
): string {
  const headers = ["client_name", "mobile", "type", "text", "created_at"];
  const rows = activities.map((a) => {
    const client = clientsById.get(a.client_id);
    return [
      client?.name ?? "",
      client?.mobile ?? "",
      a.type,
      a.text,
      a.created_at,
    ]
      .map(sanitizeCsvCell)
      .join(",");
  });
  return [headers.join(","), ...rows].join("\r\n");
}

export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const input = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

export interface CsvImportRowError {
  rowNumber: number;
  message: string;
}

export interface CsvImportResult {
  validRows: ClientInput[];
  errors: CsvImportRowError[];
}

export function parseAndValidateClientsCsv(text: string): CsvImportResult {
  const matrix = parseCsvMatrix(text);
  if (matrix.length < 2) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message: "CSV must include a header row and at least one data row.",
        },
      ],
    };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  const nameIdx = idx("name");
  const mobileIdx = idx("mobile");
  const amountIdx = idx("amount");
  const placeIdx = idx("place");
  const loanTypeIdx = idx("loan_type");
  const altIdx = idx("alt_contact");
  const statusIdx = idx("status");
  const followUpIdx = idx("next_follow_up");
  const notesIdx = idx("notes");

  if (nameIdx === -1 || mobileIdx === -1 || amountIdx === -1 || placeIdx === -1) {
    return {
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          message:
            "Missing required columns: name, mobile, amount, and place are required.",
        },
      ],
    };
  }

  const validRows: ClientInput[] = [];
  const errors: CsvImportRowError[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const raw = matrix[i];
    const rowNumber = i + 1;
    const get = (colIdx: number) =>
      colIdx >= 0 && colIdx < raw.length ? raw[colIdx].trim() : "";

    const name = get(nameIdx);
    const mobile = normalizeDigits(get(mobileIdx));
    const amountRaw = get(amountIdx);
    const amount = Number(amountRaw);
    const place = get(placeIdx);
    const loanTypeRaw = get(loanTypeIdx) || LOAN_TYPES[0];
    const altContact = get(altIdx) || null;
    const statusRaw = get(statusIdx) || "Lead";
    const followUpRaw = get(followUpIdx);
    const notes = get(notesIdx) || null;

    if (!name) {
      errors.push({ rowNumber, message: "Name is required." });
      continue;
    }
    if (mobile.length !== 10) {
      errors.push({ rowNumber, message: "Mobile must be 10 digits." });
      continue;
    }
    if (amountRaw === "" || !Number.isFinite(amount) || amount < 0) {
      errors.push({ rowNumber, message: "Amount must be 0 or greater." });
      continue;
    }
    if (!place) {
      errors.push({ rowNumber, message: "Place is required." });
      continue;
    }
    if (!(LOAN_TYPES as readonly string[]).includes(loanTypeRaw)) {
      errors.push({
        rowNumber,
        message: `Invalid loan_type "${loanTypeRaw}".`,
      });
      continue;
    }
    if (!(CLIENT_STATUSES as readonly string[]).includes(statusRaw)) {
      errors.push({ rowNumber, message: `Invalid status "${statusRaw}".` });
      continue;
    }
    if (followUpRaw && !/^\d{4}-\d{2}-\d{2}$/.test(followUpRaw)) {
      errors.push({
        rowNumber,
        message: "next_follow_up must be YYYY-MM-DD.",
      });
      continue;
    }

    validRows.push({
      name,
      loan_type: loanTypeRaw,
      amount,
      mobile,
      alt_contact: altContact,
      place,
      status: statusRaw as ClientStatus,
      next_follow_up: followUpRaw || null,
      notes,
    });
  }

  return { validRows, errors };
}
