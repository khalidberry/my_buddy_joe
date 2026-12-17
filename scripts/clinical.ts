/**
 * Turns the clinicians' YAML into the one JSON file the app reads.
 *   bun run clinical           rebuild
 *   bun run clinical --stamp   record the fingerprint of every approved file
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { ClinicalRules } from "../engine/clinical-schema";

const ROOT = join(import.meta.dir, "..");
const OUT = join(ROOT, "engine/clinical.generated.json");
export const FILES = [
  "reading",
  "red-flags",
  "missed-days",
  "wording",
  "boundaries",
  "cases",
] as const;

const Review = z.object({
  version: z.number().int().positive(),
  status: z.enum(["draft", "approved"]),
  reviewer: z.string().nullable(),
  approved_on: z.coerce.string().nullable(),
  fingerprint: z.string().nullable(),
});

/** Identifies the exact rules that were approved, ignoring the review section itself. */
export function fingerprint(content: Record<string, unknown>): string {
  const { review: _, ...rules } = content;
  return createHash("sha256").update(JSON.stringify(rules)).digest("hex").slice(0, 12);
}

/** Says what is wrong with a file's approval, or null when it is honest. */
export function approvalProblem(content: Record<string, unknown>): string | null {
  const review = Review.parse(content.review);
  if (review.status === "draft") return null;
  if (!review.reviewer || !review.approved_on) return "approved without a name and a date";
  if (review.fingerprint !== fingerprint(content)) return "changed since it was approved";
  return null;
}

export function readFile(name: string): Record<string, unknown> {
  return parse(readFileSync(join(ROOT, `clinical/${name}.yaml`), "utf8"));
}

export function build(): ClinicalRules {
  const strip = ({ review: _, ...rest }: Record<string, unknown>) => rest;
  return ClinicalRules.parse({
    reading: strip(readFile("reading")),
    redFlags: strip(readFile("red-flags")),
    missedDays: strip(readFile("missed-days")),
    wording: strip(readFile("wording")),
    boundaries: strip(readFile("boundaries")),
    reviewed: FILES.every((name) => Review.parse(readFile(name).review).status === "approved"),
  });
}

if (import.meta.main) {
  if (process.argv.includes("--stamp")) {
    for (const name of FILES) {
      const content = readFile(name);
      if (Review.parse(content.review).status !== "approved") continue;
      const path = join(ROOT, `clinical/${name}.yaml`);
      const text = readFileSync(path, "utf8");
      writeFileSync(
        path,
        text.replace(/fingerprint: [^,}\n]+/, `fingerprint: "${fingerprint(content)}" `),
      );
    }
  }
  writeFileSync(OUT, `${JSON.stringify(build(), null, 2)}\n`);
  console.log("Wrote engine/clinical.generated.json");
}
