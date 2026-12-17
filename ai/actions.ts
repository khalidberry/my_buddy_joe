"use server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { type Heard, readMeal, readWords } from "./jobs";
import { run } from "./run";

/** Sorts someone's words into choices they confirm. Red flags were already checked by rule. */
export async function listen(input: string): Promise<Heard | null> {
  await auth.protect();
  return run(readWords(z.string().trim().min(1).max(500).parse(input)));
}

/** Returns the foods Joe can see, or null if he couldn't tell. The photo is never stored. */
export async function lookAtMeal(input: string): Promise<string[] | null> {
  await auth.protect();
  const jpeg = z.base64().max(900_000).parse(input);
  const plate = await run(readMeal(jpeg));
  return plate && plate.foods.length > 0 ? plate.foods : null;
}
