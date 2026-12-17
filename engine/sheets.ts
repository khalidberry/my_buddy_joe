import { addDays, type LocalDate } from "@/lib/dates";
import { blankDay, type Day } from "./types";

/** How many days Joe asks about when you first meet. */
export const REMEMBERED_DAYS = 3;

/**
 * The dates on the roll. It starts with the days someone told Joe about when
 * they met and looks forward, so nobody opens it to a row of blanks from before
 * they arrived. Once the roll is used up, it moves along with today.
 */
export function rollDates(today: LocalDate, joined: LocalDate, length: number): LocalDate[] {
  const met = addDays(joined, -REMEMBERED_DAYS);
  const oldest = addDays(today, 1 - length);
  const first = met > oldest ? met : oldest;
  return Array.from({ length }, (_, i) => addDays(first, i));
}

export type Pretend = "rough" | "calm" | "weekends";

/** Fills today, if it's blank, and the days to come with made-up ones. Never saved. */
export function pretendAhead(sheets: Day[], today: LocalDate, story: Pretend): Day[] {
  return sheets.map((d, i) => {
    const told = d.medication !== null || d.gut !== null || d.flags.length > 0;
    if (d.day < today || (d.day === today && told)) return d;
    const weekend = [0, 6].includes(new Date(`${d.day}T00:00:00Z`).getUTCDay());
    const missed = story === "weekends" && weekend;
    return {
      ...blankDay(d.day),
      medication: missed ? "missed" : "taken",
      gut: story === "rough" ? (i % 4 === 0 ? "okay" : "rough") : i % 3 === 0 ? "okay" : "good",
    };
  });
}
