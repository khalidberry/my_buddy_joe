import type { LocalDate } from "@/lib/dates";
import type { ClinicalRules } from "./clinical";
import type { Reading } from "./reading";
import { type Day, isDaily, type Kind, type Reason } from "./types";

const times = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** A plain-text summary to hand to a GI team. Facts only, with their gaps. */
export function summary(
  days: Day[],
  reading: Reading,
  kind: Kind,
  today: LocalDate,
  rules: ClinicalRules,
): string {
  const c = reading.counts;
  const window = days.length;
  const lines = [`My record, ${days[0]?.day ?? today} to ${today} (${times(window)})`];

  if (isDaily(kind)) {
    lines.push(
      `Medication (${kind}): taken ${times(c.taken)}, missed ${times(c.missed)}, not sure ${times(c.unsure)}, no record ${times(window - c.known - c.unsure)}.`,
    );
    const why = new Map<Reason, number>();
    for (const d of days) if (d.reason) why.set(d.reason, (why.get(d.reason) ?? 0) + 1);
    if (why.size > 0) {
      const list = [...why].map(
        ([r, n]) => `${rules.missedDays.reasons[r].label.toLowerCase()} (${n})`,
      );
      lines.push(`Why I missed days: ${list.join("; ")}.`);
    }
  } else {
    lines.push(`Medication: ${kind}, not taken daily.`);
  }

  lines.push(
    `Gut: rough ${times(c.rough)}, good or okay ${times(c.gutKnown - c.rough)}, no record ${times(window - c.gutKnown)}.`,
  );
  const flagged = days.filter((d) => d.flags.length > 0);
  for (const d of flagged) {
    lines.push(
      `${d.day}: ${d.flags.map((f) => rules.redFlags.flags[f].label.toLowerCase()).join(", ")}.`,
    );
  }
  if (c.recalled > 0) lines.push(`${times(c.recalled)} filled in later, from memory.`);
  if (reading.ask) lines.push("", `My question: ${reading.ask}`);
  return lines.join("\n");
}
