import { type Day, isDaily } from "@/engine/types";
import type { Person } from "./record";

/** What Joe says back, written by us. Used whenever the AI version isn't available. */
export function plainReflection(person: Person, days: Day[]): string {
  const it = person.nickname ?? "your medication";
  const missed = days.filter((d) => d.medication === "missed");
  const rough = days.filter((d) => d.gut === "rough").length;
  const parts: string[] = [];

  if (!isDaily(person.kind)) {
    parts.push(
      "You're between doses a lot of the time, and nobody asks how those days go. I will.",
    );
  } else if (missed.length === 0 && !days.some((d) => d.medication === "taken")) {
    parts.push("You told me what you know and didn't guess the rest. That's exactly what I need.");
  } else if (missed.length === 0) {
    parts.push(`You're already showing up for ${it}. Nobody sees that work, so I'm saying it.`);
  } else {
    const why: Record<string, string> = {
      forgot: `You're not careless about ${it}. The plan just had nothing to hold on to.`,
      no_privacy: `${it[0].toUpperCase()}${it.slice(1)} needs a door that locks, and you don't always get one.`,
      pointless: `You've kept going with ${it} without seeing much back, and that wears anyone down.`,
      ran_out: "You ran out. That's a supply chain, not a character flaw.",
      unwell: `${it[0].toUpperCase()}${it.slice(1)} made you feel unwell, so missing it made sense at the time.`,
      other: `Something got between you and ${it}, and it wasn't laziness.`,
    };
    parts.push(why[missed[0].reason ?? "other"]);
  }
  if (rough > 0) {
    parts.push(
      `And ${rough} of the last ${days.length} days ${rough === 1 ? "was" : "were"} rough. You showed up here anyway.`,
    );
  }
  return parts.join(" ");
}
