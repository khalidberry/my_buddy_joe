"use server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { clinical } from "@/engine/clinical";
import { flagsMentioned, mentionsStopping } from "@/engine/red-flags";
import type { Flag } from "@/engine/types";
import { type Heard, readMeal, readWords } from "./jobs";
import { run } from "./run";

export type Listened = { flags: Flag[]; stopping: boolean; heard: Heard | null };

/** Red flags and wanting to stop are found by rule first. The AI only sorts the rest. */
export async function listen(input: string): Promise<Listened> {
  await auth.protect();
  const text = z.string().trim().min(1).max(500).parse(input);
  const flags = flagsMentioned(text, clinical);
  const stopping = mentionsStopping(text, clinical);
  return { flags, stopping, heard: await run(readWords(text)) };
}

/** Returns the foods Joe can see, or null if he couldn't tell. The photo is never stored. */
export async function lookAtMeal(input: string): Promise<string[] | null> {
  await auth.protect();
  const jpeg = z.base64().max(900_000).parse(input);
  const plate = await run(readMeal(jpeg));
  return plate && plate.foods.length > 0 ? plate.foods : null;
}
