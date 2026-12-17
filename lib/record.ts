import "server-only";
import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { Day, Kind, Plan, Step } from "@/engine/types";
import { type LocalDate, localDate } from "./dates";
import { db } from "./supabase";

export type Person = {
  name: string;
  kind: Kind;
  nickname: string | null;
  habit: string;
  line: string | null;
  step: Step | null;
  reflection: string | null;
  joined: LocalDate;
};
export type Record = { person: Person; days: Day[]; plans: Plan[] };

/** Where the person is, from their browser. Falls back to UTC if it's missing or made up. */
export async function timeZone(): Promise<string> {
  const zone = decodeURIComponent((await cookies()).get("tz")?.value ?? "UTC");
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    return "UTC";
  }
}

export async function today(): Promise<LocalDate> {
  return localDate(new Date(), await timeZone());
}

/** Everything Joe knows about the signed-in person, or null before they've met. */
export async function getRecord(): Promise<Record | null> {
  // Checked first, so Next.js knows this depends on who's asking and never pre-builds it.
  await auth.protect();
  const client = db();
  const [people, days, plans] = await Promise.all([
    client.from("people").select().maybeSingle(),
    client.from("days").select().order("day"),
    client.from("plans").select().order("created_at"),
  ]);
  const error = people.error ?? days.error ?? plans.error;
  if (error) throw new Error(`Couldn't read the record: ${error.message}`);
  if (!people.data) return null;

  const p = people.data;
  return {
    person: {
      name: p.name,
      kind: p.medication_kind,
      nickname: p.nickname,
      habit: p.habit,
      line: p.line_to_self,
      step: p.small_step,
      reflection: p.reflection,
      joined: localDate(new Date(p.created_at), await timeZone()),
    },
    days: (days.data ?? []).map((d) => ({
      day: d.day,
      medication: d.medication,
      gut: d.gut,
      reason: d.reason,
      flags: d.flags,
      meals: d.meals,
      stepDone: d.step_done,
      recalled: d.recalled,
    })),
    plans: (plans.data ?? []).map((x) => ({ cueId: x.cue_id, status: x.status })),
  };
}
