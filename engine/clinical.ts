import generated from "./clinical.generated.json";
import { ClinicalRules } from "./clinical-schema";

export type { ClinicalRules } from "./clinical-schema";

export const clinical: ClinicalRules = ClinicalRules.parse(generated);

/** Fills "{taken} of {known}" from the facts. A missing fact is a bug, so it throws. */
export function fill(text: string, facts: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = facts[key];
    if (value === undefined) throw new Error(`No fact called "${key}" for: ${text}`);
    return String(value);
  });
}
