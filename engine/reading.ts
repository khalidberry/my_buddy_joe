import { addDays, isWeekend, type LocalDate, lastDays } from "@/lib/dates";
import { type ClinicalRules, fill } from "./clinical";
import { careAlert } from "./red-flags";
import { type Day, isDaily, type Kind } from "./types";

export type Stage = "too_early" | "early_hint" | "pattern";
export type Finding = keyof ClinicalRules["reading"]["findings"];

export type Reading = {
  stage: Stage;
  finding: Finding;
  counts: {
    known: number;
    taken: number;
    missed: number;
    unsure: number;
    gutKnown: number;
    rough: number;
    recalled: number;
  };
  /** Set only when misses really do bunch up on weekends. */
  weekend: { misses: number; of: number } | null;
  /** What is missing before Joe can say more. Zero means nothing. */
  needed: number;
  needs: "medication" | "gut" | null;
  headline: string;
  body: string;
  ask: string | null;
};

/**
 * Says whether there is a steady enough record to ask the question.
 * It never compares gut days by whether the medication was taken that day.
 */
export function read(days: Day[], today: LocalDate, kind: Kind, rules: ClinicalRules): Reading {
  const r = rules.reading;
  const window = new Set(lastDays(today, r.window_days));
  const recent = days.filter((d) => window.has(d.day));

  const taken = recent.filter((d) => d.medication === "taken").length;
  const misses = recent.filter((d) => d.medication === "missed");
  const known = taken + misses.length;
  const gutKnown = recent.filter((d) => d.gut !== null).length;
  const rough = recent.filter((d) => d.gut === "rough").length;

  const counts = {
    known,
    taken,
    missed: misses.length,
    unsure: recent.filter((d) => d.medication === "unsure").length,
    gutKnown,
    rough,
    recalled: recent.filter((d) => d.recalled).length,
  };

  const stageFor = (n: number): Stage =>
    n >= r.pattern_from ? "pattern" : n >= r.early_hint_from ? "early_hint" : "too_early";
  let stage = stageFor(known);

  const weekendMisses = misses.filter((d) => isWeekend(d.day)).length;
  const weekend =
    stage === "pattern" &&
    misses.length >= r.weekend.min_misses &&
    weekendMisses / misses.length >= r.weekend.share
      ? { misses: weekendMisses, of: misses.length }
      : null;

  let finding: Finding;
  let needs: Reading["needs"] = null;
  let needed = 0;
  if (!isDaily(kind)) {
    finding = "not_daily";
  } else if (stage === "too_early") {
    finding = "too_early";
    needs = "medication";
    needed = r.early_hint_from - known;
  } else if (taken / known < r.steady_share) {
    finding = "routine_first";
  } else if (gutKnown < r.early_hint_from) {
    finding = "too_early";
    needs = "gut";
    needed = r.early_hint_from - gutKnown;
  } else {
    // This says something about the gut too, so it's only as sure as the thinner record.
    stage = stageFor(Math.min(known, gutKnown));
    if (rough / gutKnown >= r.rough_share) finding = "steady_rough";
    else finding = unsettled(recent, today, rules) ? "steady_unsettled" : "steady_calm";
  }

  const words = r.findings[finding];
  const facts = { ...counts, gut_known: gutKnown, calm: gutKnown - rough, needed };
  const canAsk = words.ask && (finding !== "not_daily" || gutKnown > 0);
  return {
    stage,
    finding,
    counts,
    weekend,
    needed,
    needs,
    headline: words.headline,
    body: fill(words.body, facts),
    ask: canAsk && words.ask ? fill(words.ask, facts) : null,
  };
}

/** A red flag, a run of rough days, or a rougher second week. None of these get praise. */
function unsettled(recent: Day[], today: LocalDate, rules: ClinicalRules): boolean {
  if (recent.some((d) => d.flags.length > 0) || careAlert(recent, today, rules)) return true;
  const told = recent.filter((d) => d.gut !== null);
  const weekAgo = addDays(today, -7);
  const before = told.filter((d) => d.day <= weekAgo);
  const lately = told.filter((d) => d.day > weekAgo);
  if (Math.min(before.length, lately.length) < rules.reading.compare_weeks_from) return false;
  const share = (ds: Day[]) => ds.filter((d) => d.gut === "rough").length / ds.length;
  return share(lately) > share(before);
}
