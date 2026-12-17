// Browser persistence for lanes and groups. Saved to localStorage so a
// refresh or a closed tab does not lose the venue's state.

import type { Group, Lane } from "@/types";

export const STORAGE_KEY = "axe-lane-command-center:v1";

/** Minimal storage contract, so tests can use an in-memory fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PersistedState {
  version: 1;
  lanes: Lane[];
  groups: Group[];
}

/**
 * Read persisted lanes and groups. Returns null when there is nothing
 * stored, the data is corrupt, or the shape/version does not match, so
 * the caller falls back to its defaults.
 */
export function loadState(storage: StorageLike, key: string = STORAGE_KEY): PersistedState | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Partial<PersistedState>;
    if (candidate.version !== 1) return null;
    if (!Array.isArray(candidate.lanes) || !Array.isArray(candidate.groups)) return null;
    return candidate as PersistedState;
  } catch {
    return null;
  }
}

/** Persist lanes and groups. Best-effort: storage errors are swallowed. */
export function saveState(
  storage: StorageLike,
  lanes: Lane[],
  groups: Group[],
  key: string = STORAGE_KEY
): void {
  try {
    const state: PersistedState = { version: 1, lanes, groups };
    storage.setItem(key, JSON.stringify(state));
  } catch {
    // Quota or privacy-mode errors should never break the app.
  }
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadBrowserState(): PersistedState | null {
  const storage = browserStorage();
  return storage ? loadState(storage) : null;
}

export function saveBrowserState(lanes: Lane[], groups: Group[]): void {
  const storage = browserStorage();
  if (storage) saveState(storage, lanes, groups);
}
