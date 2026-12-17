import type { ClinicalRules } from "./clinical";

/** The first thing in AI-written text that Joe must never say, or null if it's clean. */
export function breaksBoundary(text: string, rules: ClinicalRules): string | null {
  const plain = text.toLowerCase().replace(/[’‘]/g, "'");
  for (const { why, words } of rules.boundaries.never_say) {
    const found = words.some((w) =>
      new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(plain),
    );
    if (found) return why;
  }
  return null;
}

const NUMBER_WORDS =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen".split(
    " ",
  );

/**
 * Every number in the text, as digits or words. "One" is skipped because it's
 * usually not a count ("that one", "one of those days").
 */
export function numbersIn(text: string): number[] {
  const digits = [...text.matchAll(/\d+/g)].map((m) => Number(m[0]));
  const words = [...text.toLowerCase().matchAll(/[a-z]+/g)]
    .map((m) => NUMBER_WORDS.indexOf(m[0]))
    .filter((n) => n >= 0 && n !== 1);
  return [...digits, ...words];
}
