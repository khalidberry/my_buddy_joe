/** Joe's everyday lines. Anything that touches care lives in clinical/wording.yaml instead. */

export const MOMENTS = [
  "Picked a seat by how far it is from the bathroom.",
  "Said “stomach bug” because the real answer takes 20 minutes.",
  "Heard “but you look fine” on a day you really weren't.",
  "Asked what to eat. Got a website.",
] as const;

export function openingReply(count: number): string {
  return [
    "None? Lucky. Come in anyway, I'll show you around.",
    "One's enough. I believe you.",
    "Two. I had a feeling about you.",
    "Three. Oh, you're one of us.",
    "All four. Somebody get this person a spare roll. Oh, wait.",
  ][Math.min(Math.max(count, 0), 4)];
}
