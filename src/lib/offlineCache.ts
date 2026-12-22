import type { Activity, Client } from "./types";

const OFFLINE_CACHE_KEY = "lcb_offline_cache_v1";

export interface OfflineCachePayload {
  userId: string;
  clients: Client[];
  activitiesByClient: Record<string, Activity[]>;
  savedAt: string;
}

export function writeOfflineCache(payload: OfflineCachePayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors on constrained devices
  }
}

export function readOfflineCache(userId: string): OfflineCachePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineCachePayload;
    if (!parsed || parsed.userId !== userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOfflineCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(OFFLINE_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
