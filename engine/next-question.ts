import { addDays, isWeekend, type LocalDate } from "@/lib/dates";
import type { ClinicalRules } from "./clinical";
import { read } from "./reading";
import { type CareAlert, careAlert, careKey } from "./red-flags";
import { blankDay, type Day, isDaily, type Kind, type Plan, type Step } from "./types";

export type Question =
  | { ask: "care"; alert: CareAlert }
  | { ask: "yesterday"; day: LocalDate }
  | { ask: "reason"; day: LocalDate }
  | { ask: "medication"; day: LocalDate; slippery: boolean }
  | { ask: "gut"; day: LocalDate }
  | { ask: "new_plan" }
  | { ask: "step"; day: LocalDate; step: Step }
  | { ask: "nothing" };

type State = {
  days: Day[];
  plans: Plan[];
  kind: Kind;
  step: Step | null;
  today: LocalDate;
  joined: LocalDate;
  /** Things the person has already seen or waved away on this visit. */
  seen: string[];
};

/** Picks the one question that matters now. The order is the product. */
export function nextQuestion(state: State, rules: ClinicalRules): Question {
  const { days, plans, kind, step, today, joined, seen } = state;
  const find = (day: LocalDate) => days.find((d) => d.day === day) ?? blankDay(day);
  const yesterday = addDays(today, -1);
  const now = find(today);
  const before = find(yesterday);
  const daily = isDaily(kind);

  const alert = careAlert(days, today, rules);
  if (alert && !seen.includes(careKey(alert))) return { ask: "care", alert };

  const unanswered = daily ? before.medication === null : before.gut === null;
  if (unanswered && joined <= yesterday && !seen.includes("yesterday")) {
    return { ask: "yesterday", day: yesterday };
  }

  for (const d of [now, before]) {
    if (d.medication === "missed" && d.reason === null && !seen.includes(`reason:${d.day}`)) {
      return { ask: "reason", day: d.day };
    }
  }

  if (daily && now.medication === null) {
    const slippery = isWeekend(today) && read(days, today, kind, rules).weekend !== null;
    return { ask: "medication", day: today, slippery };
  }
  if (now.gut === null) return { ask: "gut", day: today };

  const hasPlan = plans.some((p) => p.status === "active");
  const planBroke = plans.some((p) => p.status === "broken");
  if (planBroke && !hasPlan && !seen.includes("new_plan")) return { ask: "new_plan" };

  // A rough day asks for nothing extra.
  if (step && now.stepDone === null && now.gut !== "rough" && !seen.includes("step")) {
    return { ask: "step", day: today, step };
  }
  return { ask: "nothing" };
}
