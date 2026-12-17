import { addDays, type LocalDate } from "@/lib/dates";
import type { ClinicalRules } from "./clinical";
import { type Day, FLAGS, type Flag } from "./types";

export type CareAlert = {
  flags: Flag[];
  /** The most recent day with a flag, so it can be taken back if it was a mistake. */
  flagDay: LocalDate | null;
  roughRun: number;
};

/** Names an alert, so reading one card never hides a new one. */
export const careKey = (a: CareAlert) => `care:${a.flagDay}:${a.flags.join()}:${a.roughRun}`;

/** Decides whether to show the care-team card. Only code makes this call. */
export function careAlert(days: Day[], today: LocalDate, rules: ClinicalRules): CareAlert | null {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const yesterday = addDays(today, -1);
  const flagged = [today, yesterday].filter((day) => byDay.get(day)?.flags.length);
  const flags = FLAGS.filter((f) => flagged.some((day) => byDay.get(day)?.flags.includes(f)));

  // A run can end today, or yesterday if today hasn't been logged yet.
  let cursor = byDay.get(today)?.gut ? today : yesterday;
  let roughRun = 0;
  while (byDay.get(cursor)?.gut === "rough") {
    roughRun += 1;
    cursor = addDays(cursor, -1);
  }

  const longRun = roughRun >= rules.redFlags.rough_days_in_a_row;
  if (flags.length === 0 && !longRun) return null;
  return { flags, flagDay: flagged[0] ?? null, roughRun: longRun ? roughRun : 0 };
}

const mentions = (text: string, words: string[]) => {
  const plain = text.toLowerCase().replace(/[’‘]/g, "'");
  return words.some((w) =>
    new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(plain),
  );
};

/**
 * Finds worrying words in what someone typed. Joe then asks, even for
 * "no blood today", because asking once too often beats missing it.
 */
export function flagsMentioned(text: string, rules: ClinicalRules): Flag[] {
  return FLAGS.filter((flag) => {
    const { words, together } = rules.redFlags.flags[flag];
    return mentions(text, words) || together?.every((list) => mentions(text, list));
  });
}

export function mentionsStopping(text: string, rules: ClinicalRules): boolean {
  return mentions(text, rules.wording.stopping.words);
}
