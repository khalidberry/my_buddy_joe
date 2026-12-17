import { type ClinicalRules, fill } from "./clinical";
import type { Plan, Reason } from "./types";

export type Cue = { id: string; text: string };
export type Help =
  | { kind: "cue"; reply: string; cue: Cue }
  | { kind: "out_of_cues"; reply: string }
  | { kind: "record"; reply: string; body: string }
  | { kind: "ask"; reply: string; who: string; text: string }
  | { kind: "words"; reply: string };

/** The right help for the reason. A cue that failed or was turned down never comes back. */
export function helpFor(
  reason: Reason,
  habit: string,
  plans: Plan[],
  rules: ClinicalRules,
  rough = false,
): Help {
  const r = rules.missedDays.reasons[reason];
  const reply = rough ? (r.gentle ?? r.reply) : r.reply;
  switch (r.help) {
    case "cue": {
      const tried = new Set(plans.map((p) => p.cueId));
      const next = r.cues?.find((c) => !tried.has(c.id));
      return next
        ? { kind: "cue", reply, cue: { id: next.id, text: fill(next.text, { habit }) } }
        : { kind: "out_of_cues", reply };
    }
    case "record":
      return { kind: "record", reply, body: r.body ?? "" };
    case "ask": {
      const q = rules.wording.questions[r.ask ?? "unwell"];
      return { kind: "ask", reply, who: q.who, text: q.text };
    }
    case "words":
      return { kind: "words", reply };
  }
}

/** The words for a cue someone is already using. */
export function cueText(cueId: string, habit: string, rules: ClinicalRules): string | null {
  for (const reason of Object.values(rules.missedDays.reasons)) {
    const cue = reason.cues?.find((c) => c.id === cueId);
    if (cue) return fill(cue.text, { habit });
  }
  return null;
}
