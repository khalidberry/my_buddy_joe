import type { Kind, Step } from "@/engine/types";

/** Joe's everyday lines. Anything that touches care lives in clinical/wording.yaml instead. */

export const MOMENTS = [
  "Picked a seat by how far it is from the bathroom.",
  "Said “stomach bug” because the real answer takes 20 minutes.",
  "Heard “but you look fine” on a day you really weren't.",
  "Asked what to eat. Got a website.",
] as const;

export function openingReply(count: number): string {
  return [
    "None? Show-off. Come in anyway, I'll show you how the other half sits.",
    "One's enough. I believe you. I've seen things.",
    "Two. I had a feeling. You checked where the bathroom was first.",
    "Three. Oh, you're one of us. There's no jacket, but you already know every toilet in town.",
    "All four. Somebody get this person a spare roll. Oh, wait. Hi.",
  ][Math.min(Math.max(count, 0), 4)];
}

export const KIND_CHOICES: { kind: Kind; label: string; reply: string }[] = [
  { kind: "pill", label: "Pill", reply: "Pill. The classic. Goes in the respectable end." },
  {
    kind: "suppository",
    label: "Suppository",
    reply: "Suppository. Glamorous. I've seen worse angles, trust me.",
  },
  {
    kind: "enema",
    label: "Enema",
    reply: "Enema. You deserve a medal, a podcast and a very good towel.",
  },
  {
    kind: "injection",
    label: "Injection",
    reply: "Injection. Braver than me. I fall apart if I get damp.",
  },
  {
    kind: "infusion",
    label: "Infusion",
    reply: "Infusion. A chair, a drip and somebody else's choice of TV channel.",
  },
];

export const HABITS = [
  "brush your teeth",
  "plug in your phone",
  "make your coffee",
  "feed the pet",
  "take off your glasses",
] as const;

export const STEP_WORDS: Record<Step, { label: string; ask: string; yes: string; no: string }> = {
  walk: {
    label: "A short walk",
    ask: "Did you get a walk in?",
    yes: "Good. Fresh air and everything. I only go out in shopping bags.",
    no: "Fine. The pavement will be there tomorrow.",
  },
  meal: {
    label: "One meal at a regular time",
    ask: "Did you eat at your usual time?",
    yes: "Look at you, with a schedule. Like a train, but on time.",
    no: "Fine. Tomorrow has meals too.",
  },
  bedtime: {
    label: "A regular bedtime",
    ask: "Did you get to bed on time last night?",
    yes: "Sensible. Slightly boring. I've never been prouder.",
    no: "Fine. The bed isn't offended.",
  },
};

/** Joe's reply after the last three days. No jokes if they were mostly rough. */
export function recallReply(days: { medication?: string | null; gut?: string | null }[]): string {
  const rough = days.filter((d) => d.gut === "rough").length;
  const missed = days.filter((d) => d.medication === "missed").length;
  const unsure = days.filter((d) => d.medication === "unsure").length;
  const taken = days.filter((d) => d.medication === "taken").length;
  if (rough >= 2) return "That sounds like a hard few days. Thank you for telling me.";
  if (missed > 0) {
    return rough > 0
      ? "Thanks for being straight with me."
      : "Thanks for being straight with me. Most people round up. I live in a bathroom, I hear things.";
  }
  if (unsure > 0) return "“Not sure” is a real answer. Better than a confident guess.";
  if (taken === 3 && rough === 0) {
    return "Three for three. I'd applaud, but look at me. No arms.";
  }
  return "Got it. That's a start.";
}
