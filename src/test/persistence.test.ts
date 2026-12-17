import { describe, expect, test } from "vitest";
import {
  STORAGE_KEY,
  loadState,
  saveState,
  type StorageLike,
} from "@/utils/persistence";
import type { Group, Lane } from "@/types";

const makeStorage = (initial?: Record<string, string>): StorageLike & {
  data: Record<string, string>;
} => ({
  data: { ...(initial ?? {}) },
  getItem(key: string) {
    return key in this.data ? this.data[key]! : null;
  },
  setItem(key: string, value: string) {
    this.data[key] = value;
  },
});

const lane: Lane = { id: "lane-1", name: "Lane 1", session: null };
const occupiedLane: Lane = {
  id: "lane-2",
  name: "Lane 2",
  session: {
    id: "session-1",
    groupId: "group-1",
    startTime: 1000,
    endTime: 2000,
    duration: 60,
    status: "occupied",
    pausedAt: null,
    totalPausedTime: 0,
    notes: "birthday group",
  },
};
const group: Group = {
  id: "group-1",
  name: "Team Alpha",
  participantCount: 5,
  eventType: "Birthday",
  teamLead: "John Smith",
};

describe("saveState / loadState", () => {
  test("round-trips lanes and groups, including live sessions", () => {
    const storage = makeStorage();
    saveState(storage, [lane, occupiedLane], [group]);
    const restored = loadState(storage);
    expect(restored).toEqual({
      version: 1,
      lanes: [lane, occupiedLane],
      groups: [group],
    });
  });

  test("writes to the versioned storage key", () => {
    const storage = makeStorage();
    saveState(storage, [lane], [group]);
    expect(Object.keys(storage.data)).toEqual([STORAGE_KEY]);
  });

  test("returns null when nothing is stored", () => {
    expect(loadState(makeStorage())).toBeNull();
  });

  test("returns null for corrupt JSON instead of throwing", () => {
    const storage = makeStorage({ [STORAGE_KEY]: "{not json" });
    expect(loadState(storage)).toBeNull();
  });

  test("returns null for a different schema version", () => {
    const storage = makeStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 99, lanes: [], groups: [] }),
    });
    expect(loadState(storage)).toBeNull();
  });

  test("returns null when lanes or groups are not arrays", () => {
    const storage = makeStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 1, lanes: "nope", groups: [] }),
    });
    expect(loadState(storage)).toBeNull();
  });

  test("saveState swallows storage errors", () => {
    const failing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota exceeded");
      },
    };
    expect(() => saveState(failing, [lane], [group])).not.toThrow();
  });
});
