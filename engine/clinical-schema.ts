import { z } from "zod";
import { FLAGS, REASONS } from "./types";

const share = z.number().min(0).max(1);
const finding = z.object({ headline: z.string(), body: z.string(), ask: z.string().optional() });
const cue = z.object({ id: z.string(), text: z.string() });
const reason = z.object({
  label: z.string(),
  reply: z.string(),
  gentle: z.string().optional(),
  help: z.enum(["cue", "record", "ask", "words"]),
  cues: z.array(cue).min(1).optional(),
  body: z.string().optional(),
  ask: z.enum(["ran_out", "unwell"]).optional(),
});
const question = z.object({ who: z.string(), text: z.string(), note: z.string().optional() });

/** The shape a clinician's file must have. A typo fails the build, not a patient. */
export const ClinicalRules = z.object({
  reading: z.object({
    window_days: z.number().int().positive(),
    early_hint_from: z.number().int().positive(),
    pattern_from: z.number().int().positive(),
    steady_share: share,
    rough_share: share,
    weekend: z.object({ min_misses: z.number().int().positive(), share }),
    compare_weeks_from: z.number().int().positive(),
    findings: z.object({
      too_early: finding,
      routine_first: finding,
      steady_rough: finding,
      steady_unsettled: finding,
      steady_calm: finding,
      not_daily: finding,
    }),
    always: z.string(),
  }),
  redFlags: z.object({
    flags: z.record(
      z.enum(FLAGS),
      z.object({
        label: z.string(),
        confirm: z.string(),
        words: z.array(z.string()).min(1),
        together: z.array(z.array(z.string()).min(1)).optional(),
      }),
    ),
    rough_days_in_a_row: z.number().int().positive(),
    card: z.object({
      title: z.string(),
      body: z.string(),
      emergency: z.string(),
      rough_run: z.string(),
    }),
  }),
  missedDays: z.object({ reasons: z.record(z.enum(REASONS), reason) }),
  wording: z.object({
    questions: z.object({
      unsure: question,
      ran_out: question,
      unwell: question,
      stopping: question,
    }),
    stopping: z.object({ words: z.array(z.string()).min(1), reply: z.string() }),
    two_weeks: z.string(),
    not_reviewed: z.string(),
  }),
  boundaries: z.object({
    never_say: z.array(z.object({ why: z.string(), words: z.array(z.string()).min(1) })),
  }),
  reviewed: z.boolean(),
});
export type ClinicalRules = z.infer<typeof ClinicalRules>;
