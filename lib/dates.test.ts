import { expect, test } from "bun:test";
import { addDays, isWeekend, lastDays, localDate, weekday } from "./dates";

test("a late night in New York is still that day, though it is tomorrow in UTC", () => {
  const lateNight = new Date("2026-12-18T04:30:00Z");
  expect(localDate(lateNight, "America/New_York")).toBe("2026-12-17");
  expect(localDate(lateNight, "UTC")).toBe("2026-12-18");
});

test("days roll over months, years and clock changes", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
  expect(lastDays("2027-01-02", 3)).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
});

test("weekdays belong to the date, not the server", () => {
  expect(weekday("2026-12-19")).toBe("Saturday");
  expect(isWeekend("2026-12-20")).toBe(true);
  expect(isWeekend("2026-12-21")).toBe(false);
});
