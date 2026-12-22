import { beforeEach, describe, expect, it } from "vitest";
import {
  clearOfflineCache,
  readOfflineCache,
  writeOfflineCache,
} from "../offlineCache";
import type { Client } from "../types";

const sampleClient: Client = {
  id: "c1",
  owner: "u1",
  name: "Cached Client",
  loan_type: "Home",
  amount: 400000,
  mobile: "9876543210",
  alt_contact: null,
  place: "Madurai",
  status: "Lead",
  status_changed_at: "2026-12-01T00:00:00Z",
  next_follow_up: null,
  notes: null,
  created_at: "2026-12-01T00:00:00Z",
};

describe("offlineCache", () => {
  beforeEach(() => {
    clearOfflineCache();
  });

  it("stores and reads cache per userId and clears on sign-out", () => {
    writeOfflineCache({
      userId: "user-1",
      clients: [sampleClient],
      activitiesByClient: {},
      savedAt: "2026-12-22T10:00:00Z",
    });

    expect(readOfflineCache("user-1")?.clients).toHaveLength(1);
    expect(readOfflineCache("user-2")).toBeNull();

    clearOfflineCache();
    expect(readOfflineCache("user-1")).toBeNull();
  });
});
