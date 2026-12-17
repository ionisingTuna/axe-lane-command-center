import { describe, expect, test } from "vitest";
import {
  formatTimeMMSS,
  formatTimeHHMMSS,
  minutesToMs,
  getTimeRemaining,
  getElapsedTime,
  formatTimestamp,
} from "@/utils/timeUtils";

describe("formatTimeMMSS", () => {
  test("formats minutes and seconds", () => {
    expect(formatTimeMMSS(0)).toBe("00:00");
    expect(formatTimeMMSS(59_000)).toBe("00:59");
    expect(formatTimeMMSS(60_000)).toBe("01:00");
    expect(formatTimeMMSS(5 * 60_000 + 30_000)).toBe("05:30");
    expect(formatTimeMMSS(25 * 60_000)).toBe("25:00");
  });

  test("clamps negative values to zero", () => {
    expect(formatTimeMMSS(-1000)).toBe("00:00");
  });
});

describe("formatTimeHHMMSS", () => {
  test("formats hours, minutes and seconds", () => {
    expect(formatTimeHHMMSS(0)).toBe("00:00:00");
    expect(formatTimeHHMMSS(3_600_000 + 2 * 60_000 + 5_000)).toBe("01:02:05");
  });
});

describe("minutesToMs", () => {
  test("converts minutes to milliseconds", () => {
    expect(minutesToMs(1)).toBe(60_000);
    expect(minutesToMs(90)).toBe(5_400_000);
  });
});

describe("getTimeRemaining", () => {
  test("returns 00:00 without an end time", () => {
    expect(getTimeRemaining(null)).toBe("00:00");
  });

  test("counts down to the end time and never goes negative", () => {
    expect(getTimeRemaining(Date.now() + 60_000)).toBe("01:00");
    expect(getTimeRemaining(Date.now() - 1000)).toBe("00:00");
  });
});

describe("getElapsedTime", () => {
  test("returns 00:00:00 without a start time", () => {
    expect(getElapsedTime(null, null)).toBe("00:00:00");
  });

  test("subtracts paused time from the elapsed total", () => {
    const now = Date.now();
    const start = now - 10_000;
    // paused 4s ago, after 6s of running
    expect(getElapsedTime(start, now - 4_000, 0)).toBe("00:00:06");
  });
});

describe("formatTimestamp", () => {
  test("returns a placeholder without a timestamp", () => {
    expect(formatTimestamp(null)).toBe("--:--");
  });
});
