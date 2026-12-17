"use server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { reflect, withNickname } from "@/ai/jobs";
import { run } from "@/ai/run";
import { clinical } from "@/engine/clinical";
import { FLAGS, GUT, isDaily, KINDS, MEDICATION, REASONS, STEPS } from "@/engine/types";
import { addDays } from "./dates";
import { getRecord, today } from "./record";
import { db } from "./supabase";

const CUE_IDS = Object.values(clinical.missedDays.reasons).flatMap((r) =>
  (r.cues ?? []).map((c) => c.id),
);

const DayPatch = z.object({
  day: z.iso.date(),
  medication: z.enum(MEDICATION).nullable().optional(),
  gut: z.enum(GUT).nullable().optional(),
  reason: z.enum(REASONS).nullable().optional(),
  flags: z.array(z.enum(FLAGS)).max(FLAGS.length).optional(),
  meals: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  stepDone: z.boolean().nullable().optional(),
});
export type DayPatch = z.infer<typeof DayPatch>;

const PlanChoice = z.object({
  cueId: z.enum(CUE_IDS as [string, ...string[]]),
  status: z.enum(["active", "broken", "rejected"]),
});
export type PlanChoice = z.infer<typeof PlanChoice>;

const Meeting = z.object({
  name: z.string().trim().min(1).max(60),
  kind: z.enum(KINDS),
  nickname: z.string().trim().max(40).nullable(),
  habit: z.string().trim().min(1).max(80),
  line: z.string().trim().max(200).nullable(),
  step: z.enum(STEPS).nullable(),
  days: z.array(DayPatch).max(3),
  plans: z.array(PlanChoice).max(CUE_IDS.length),
});
export type Meeting = z.infer<typeof Meeting>;

async function client() {
  await auth.protect();
  return db();
}

/** A day can be today or up to two weeks back. Nobody can log the future. */
async function row(patch: DayPatch) {
  const now = await today();
  if (patch.day > now || patch.day < addDays(now, -clinical.reading.window_days + 1)) {
    throw new Error("That day isn't on the roll.");
  }
  const { stepDone, ...rest } = patch;
  // A reason only makes sense for a miss, so changing the answer clears it.
  const reason =
    rest.medication !== undefined && rest.medication !== "missed" ? { reason: null } : {};
  // Adding a reason or a meal later doesn't make the day itself a memory.
  const answered = rest.medication !== undefined || rest.gut !== undefined;
  return {
    ...rest,
    ...reason,
    ...(answered ? { recalled: patch.day < now } : {}),
    ...(stepDone === undefined ? {} : { step_done: stepDone }),
    updated_at: new Date().toISOString(),
  };
}

export async function meet(input: Meeting): Promise<void> {
  const { userId } = await auth.protect();
  const m = Meeting.parse(input);
  const c = await client();
  const person = await c.from("people").upsert({
    name: m.name,
    medication_kind: m.kind,
    nickname: m.nickname || null,
    habit: m.habit,
    line_to_self: m.line || null,
    small_step: m.step,
  });
  if (person.error) throw new Error(person.error.message);
  const days = await Promise.all(m.days.map(row));
  if (days.length > 0) {
    const saved = await c.from("days").upsert(days);
    if (saved.error) throw new Error(saved.error.message);
  }
  for (const plan of m.plans) await choosePlan(plan);

  // Joe's own words about them. If this fails, the promise page uses the written version.
  const told = m.days.map(({ medication = null, gut = null, reason = null }) => ({
    medication,
    gut,
    reason,
  }));
  const said = isDaily(m.kind) && told.length > 0 ? await run(reflect(m.habit, told)) : null;
  if (said) {
    const reflection = withNickname(said.text, m.nickname || null);
    await c.from("people").update({ reflection }).eq("user_id", userId);
  }
}

export async function saveDay(input: DayPatch): Promise<void> {
  const c = await client();
  const { error } = await c.from("days").upsert(await row(DayPatch.parse(input)));
  if (error) throw new Error(error.message);
}

export async function choosePlan(input: PlanChoice): Promise<void> {
  const { cueId, status } = PlanChoice.parse(input);
  const c = await client();
  const { error } = await c
    .from("plans")
    .upsert({ cue_id: cueId, status }, { onConflict: "user_id,cue_id" });
  if (error) throw new Error(error.message);
}

export async function loadRecord() {
  await auth.protect();
  return getRecord();
}

/** Deletes everything Joe knows. Days and plans go with the person. */
export async function forgetMe(): Promise<void> {
  const { userId } = await auth.protect();
  const c = await client();
  const { error } = await c.from("people").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}
