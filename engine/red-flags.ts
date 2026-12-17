import { addDays, type LocalDate } from "@/lib/dates";
import type { ClinicalRules } from "./clinical";
import { type Day, FLAGS, type Flag } from "./types";

export type CareAlert = { flags: Flag[]; roughRun: number };

/** Decides whether to show the care-team card. Only code makes this call. */
export function careAlert(days: Day[], today: LocalDate, rules: ClinicalRules): CareAlert | null {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const flags = byDay.get(today)?.flags ?? [];

  // A run can end today, or yesterday if today hasn't been logged yet.
  let cursor = byDay.get(today)?.gut ? today : addDays(today, -1);
  let roughRun = 0;
  while (byDay.get(cursor)?.gut === "rough") {
    roughRun += 1;
    cursor = addDays(cursor, -1);
  }

  const longRun = roughRun >= rules.redFlags.rough_days_in_a_row;
  return flags.length > 0 || longRun ? { flags, roughRun: longRun ? roughRun : 0 } : null;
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
  return FLAGS.filter((flag) => mentions(text, rules.redFlags.flags[flag].words));
}

export function mentionsStopping(text: string, rules: ClinicalRules): boolean {
  return mentions(text, rules.wording.stopping.words);
}
