import type { LocalDate } from "@/lib/dates";

export const KINDS = ["pill", "suppository", "enema", "injection", "infusion"] as const;
export type Kind = (typeof KINDS)[number];
export const REASONS = ["forgot", "no_privacy", "pointless", "ran_out", "unwell", "other"] as const;
export type Reason = (typeof REASONS)[number];
export const FLAGS = ["blood", "fever", "severe_pain"] as const;
export type Flag = (typeof FLAGS)[number];
export const MEDICATION = ["taken", "missed", "unsure"] as const;
export type Medication = (typeof MEDICATION)[number];
export const GUT = ["good", "okay", "rough"] as const;
export type Gut = (typeof GUT)[number];
export const STEPS = ["walk", "meal", "bedtime"] as const;
export type Step = (typeof STEPS)[number];

/** One sheet on the roll. Null means nobody has told Joe yet. */
export type Day = {
  day: LocalDate;
  medication: Medication | null;
  gut: Gut | null;
  reason: Reason | null;
  flags: Flag[];
  meals: string[];
  stepDone: boolean | null;
  recalled: boolean;
};

export type Plan = { cueId: string; status: "active" | "broken" | "rejected" };

/** Joe can only read medications people take every day. */
export const isDaily = (kind: Kind) =>
  kind === "pill" || kind === "suppository" || kind === "enema";

export const blankDay = (day: LocalDate): Day => ({
  day,
  medication: null,
  gut: null,
  reason: null,
  flags: [],
  meals: [],
  stepDone: null,
  recalled: false,
});
